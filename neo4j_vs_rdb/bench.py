"""MySQL と Neo4j に同じ問い合わせを投げ、時間を測る。

usage: python bench.py <検証> [オプション]
  ping      何もしない問い合わせ（通信とドライバーの分の時間）
  reach     ある人から 1〜N ホップのフォローでたどれる人数
  shortest  2 人のあいだの最短経路の長さ
  monthly   月ごとのフォロー数
  insert    フォローの INSERT

時間は、クライアントで問い合わせを送ってから結果を受け取り終わるまで。
"""

import argparse
import random
import statistics
import time

import pymysql
from neo4j import GraphDatabase, Query

SEED = 1
TIMEOUT_S = 60
WARMUP_PINGS = 1000


def mysql_conn():
    conn = pymysql.connect(host="127.0.0.1", user="root", database="bench", autocommit=True)
    with conn.cursor() as c:
        c.execute(f"SET SESSION max_execution_time = {TIMEOUT_S * 1000}")
    return conn


def neo4j_session():
    """MySQL の接続と同じく、1 つのセッションを使い回す。"""
    return GraphDatabase.driver("bolt://127.0.0.1:7687", auth=None).session()


def n_users(my) -> int:
    with my.cursor() as c:
        c.execute("SELECT COUNT(*) FROM users")
        return c.fetchone()[0]


# ---- 問い合わせ ----------------------------------------------------------


def reach_join(depth: int) -> str:
    parts = []
    for d in range(1, depth + 1):
        joins = " ".join(
            f"JOIN follows f{i} ON f{i}.follower_id = f{i - 1}.followee_id" for i in range(2, d + 1)
        )
        parts.append(f"SELECT f{d}.followee_id AS id FROM follows f1 {joins} WHERE f1.follower_id = %(id)s")
    union = "\nUNION\n".join(parts)
    return f"SELECT COUNT(*) FROM (\n{union}\n) t WHERE id <> %(id)s"


REACH_RECURSIVE = """
WITH RECURSIVE r (id, depth) AS (
  SELECT %(id)s, 0
  UNION
  SELECT f.followee_id, r.depth + 1
  FROM r JOIN follows f ON f.follower_id = r.id
  WHERE r.depth < %(depth)s
)
SELECT COUNT(DISTINCT id) FROM r WHERE id <> %(id)s
"""


def reach_cypher(depth: int) -> str:
    return f"""
MATCH (u:User {{id: $id}})-[:FOLLOWS*1..{depth}]->(x)
WHERE x <> u
RETURN count(DISTINCT x)
"""


SHORTEST_SQL = """
WITH RECURSIVE r (id, depth) AS (
  SELECT %(a)s, 0
  UNION
  SELECT f.followee_id, r.depth + 1
  FROM r JOIN follows f ON f.follower_id = r.id
  WHERE r.depth < %(max_depth)s AND r.id <> %(b)s
)
SELECT MIN(depth) FROM r WHERE id = %(b)s
"""

# 両側から幅優先探索をする。1 ホップ広げるたびに SQL を 1 本発行し、届いた人はアプリケーションで持つ
EXPAND_SQL = {
    True: "SELECT DISTINCT followee_id FROM follows WHERE follower_id IN %s",
    False: "SELECT DISTINCT follower_id FROM follows WHERE followee_id IN %s",
}


def shortest_bidirectional(my, a: int, b: int, max_depth: int) -> list:
    """返り値は WITH RECURSIVE と同じ形の [(経路の長さ,)]。max_depth ホップまでに見つからなければ [(None,)]。"""
    if a == b:
        return [(0,)]
    dist = {True: {a: 0}, False: {b: 0}}  # True は a から前向き、False は b から後ろ向き
    frontier = {True: [a], False: [b]}
    for _ in range(max_depth):
        side = len(frontier[True]) <= len(frontier[False])  # 人数が少ないほうを広げる
        depth = dist[side][frontier[side][0]] + 1
        nxt, met = [], []
        for (x,) in run_mysql(my, EXPAND_SQL[side], (frontier[side],)):
            if x in dist[not side]:
                met.append(depth + dist[not side][x])
            elif x not in dist[side]:
                dist[side][x] = depth
                nxt.append(x)
        if met:  # 相手の側のホップ数は人によって違うので、この 1 ホップで届いた人を最後まで見て一番短いものを取る
            return [(min(met),)]
        if not nxt:
            break
        frontier[side] = nxt
    return [(None,)]


SHORTEST_CYPHER = """
MATCH p = SHORTEST 1 (a:User {id: $a})-[:FOLLOWS]->+(b:User {id: $b})
RETURN length(p)
"""

MONTHLY_SQL = """
SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*)
FROM follows
GROUP BY month
ORDER BY month
"""

MONTHLY_CYPHER = """
MATCH ()-[f:FOLLOWS]->()
RETURN f.created_at.year AS year, f.created_at.month AS month, count(*)
ORDER BY year, month
"""

INSERT_SQL = "INSERT INTO follows (follower_id, followee_id, created_at) VALUES (%s, %s, %s)"

INSERT_CYPHER = """
UNWIND $rows AS row
MATCH (a:User {id: row[0]})
MATCH (b:User {id: row[1]})
CREATE (a)-[:FOLLOWS {created_at: localdatetime(row[2])}]->(b)
"""


def delete_sql(n: int) -> str:
    return "DELETE FROM follows WHERE (follower_id, followee_id) IN (" + ",".join(["(%s,%s)"] * n) + ")"


DELETE_CYPHER = """
UNWIND $rows AS row
MATCH (:User {id: row[0]})-[f:FOLLOWS]->(:User {id: row[1]})
DELETE f
"""


# ---- 実行 ----------------------------------------------------------------


def run_mysql(my, sql: str, params) -> list:
    with my.cursor() as c:
        c.execute(sql, params)
        return c.fetchall()


def run_neo4j(session, cypher: str, params) -> list:
    return [tuple(r.values()) for r in session.run(Query(cypher, timeout=TIMEOUT_S), params)]


def measure(fn, runs: int, warmup: int):
    """warmup 回空回ししてから runs 回測る。返り値は (結果, 時間のミリ秒のリスト)。時間切れなら (None, None)。"""
    try:
        for _ in range(warmup):
            result = fn()
        times = []
        for _ in range(runs):
            start = time.perf_counter()
            fn()
            times.append((time.perf_counter() - start) * 1000)
        return result, times
    except Exception as e:  # 時間切れはドライバーごとに例外が違う
        print(f"    error: {type(e).__name__}: {str(e)[:120]}")
        return None, None


def report(name: str, per_start: list) -> None:
    """起点ごとの中央値を集め、その中央値・最小・最大を出す。"""
    if any(m is None for m in per_start):
        print(f"{name}\ttimeout")
        return
    print(f"{name}\t中央値 {statistics.median(per_start):,.1f} ms\t(最小 {min(per_start):,.1f}, 最大 {max(per_start):,.1f})")


def bench_ping(args, my, neo) -> None:
    for name, q in {
        "MySQL": lambda: run_mysql(my, "SELECT 1", None),
        "Neo4j": lambda: run_neo4j(neo, "RETURN 1", None),
    }.items():
        _, times = measure(q, args.runs, args.warmup)
        report(f"ping\t{name}", [statistics.median(times)])


def bench_reach(args, my, neo) -> None:
    n = n_users(my)
    starts = random.Random(SEED).sample(range(1, n + 1), args.starts)
    for depth in range(args.min_depth, args.max_depth + 1):
        cases = {
            "MySQL JOIN": lambda i: run_mysql(my, reach_join(depth), {"id": i}),
            "MySQL WITH RECURSIVE": lambda i: run_mysql(my, REACH_RECURSIVE, {"id": i, "depth": depth}),
            "Neo4j": lambda i: run_neo4j(neo, reach_cypher(depth), {"id": i}),
        }
        for name, q in cases.items():
            medians, counts = [], set()
            for i in starts:
                result, times = measure(lambda: q(i), args.runs, args.warmup)
                if times is None:
                    medians = [None]
                    break
                counts.add(result[0][0])
                medians.append(statistics.median(times))
            report(f"reach depth={depth}\t{name}", medians)
            print(f"    たどれた人数: {sorted(counts)[:3]}...{sorted(counts)[-3:]}" if counts else "")


def bench_shortest(args, my, neo) -> None:
    n = n_users(my)
    rng = random.Random(SEED)
    pairs = [tuple(rng.sample(range(1, n + 1), 2)) for _ in range(args.starts)]
    cases = {
        "MySQL WITH RECURSIVE": lambda a, b: run_mysql(
            my, SHORTEST_SQL, {"a": a, "b": b, "max_depth": args.max_depth}
        ),
        "MySQL 両側から": lambda a, b: shortest_bidirectional(my, a, b, args.max_depth),
        "Neo4j": lambda a, b: run_neo4j(neo, SHORTEST_CYPHER, {"a": a, "b": b}),
    }
    for name, q in cases.items():
        medians, lengths = [], []
        for a, b in pairs:
            result, times = measure(lambda: q(a, b), args.runs, args.warmup)
            if times is None:
                medians = [None]
                break
            lengths.append(result[0][0] if result else None)
            medians.append(statistics.median(times))
        report(f"shortest\t{name}", medians)
        print(f"    経路の長さ: {lengths}")


def bench_monthly(args, my, neo) -> None:
    for name, q in {
        "MySQL": lambda: run_mysql(my, MONTHLY_SQL, None),
        "Neo4j": lambda: run_neo4j(neo, MONTHLY_CYPHER, None),
    }.items():
        result, times = measure(q, args.runs, args.warmup)
        report(f"monthly\t{name}", None if times is None else [statistics.median(times)])
        if result:
            print(f"    {len(result)} か月、最初の月: {result[0]}")


def new_follows(my, n: int, count: int) -> list:
    """まだ無いフォローを count 件作る。"""
    rng = random.Random(SEED)
    rows = set()
    while len(rows) < count:
        cand = set()
        while len(cand) < count - len(rows):
            a, b = rng.randrange(1, n + 1), rng.randrange(1, n + 1)
            if a != b and (a, b) not in rows:
                cand.add((a, b))
        cand = list(cand)
        existing = set()
        with my.cursor() as c:
            for i in range(0, len(cand), 1000):
                chunk = cand[i : i + 1000]
                c.execute(
                    "SELECT follower_id, followee_id FROM follows WHERE (follower_id, followee_id) IN ("
                    + ",".join(["(%s,%s)"] * len(chunk)) + ")",
                    [x for p in chunk for x in p],
                )
                existing |= set(c.fetchall())
        rows |= set(cand) - existing
    return [(a, b, "2026-01-01T00:00:00") for a, b in sorted(rows)]


def bench_insert(args, my, neo) -> None:
    rows = new_follows(my, n_users(my), args.rows)
    batches = [rows[i : i + args.batch] for i in range(0, len(rows), args.batch)]

    def mysql_insert():
        my.begin()
        with my.cursor() as c:
            for b in batches:
                c.executemany(INSERT_SQL, b)
        my.commit()

    def mysql_delete():
        my.begin()
        with my.cursor() as c:
            for b in batches:
                c.execute(delete_sql(len(b)), [x for r in b for x in r[:2]])
        my.commit()

    def neo4j_insert():
        with neo.begin_transaction() as tx:
            for b in batches:
                tx.run(INSERT_CYPHER, rows=[list(r) for r in b]).consume()
            tx.commit()

    def neo4j_delete():
        with neo.begin_transaction() as tx:
            for b in batches:
                tx.run(DELETE_CYPHER, rows=[list(r[:2]) for r in b]).consume()
            tx.commit()

    for name, ins, dele in [("MySQL", mysql_insert, mysql_delete), ("Neo4j", neo4j_insert, neo4j_delete)]:
        times = []
        for k in range(args.warmup + args.runs):
            start = time.perf_counter()
            ins()
            elapsed = (time.perf_counter() - start) * 1000
            dele()
            if k >= args.warmup:
                times.append(elapsed)
        report(f"insert rows={len(rows)} batch={args.batch}\t{name}", [statistics.median(times)])


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("bench", choices=["ping", "reach", "shortest", "monthly", "insert"])
    p.add_argument("--runs", type=int, default=10, help="空回しの後に測る回数")
    p.add_argument("--warmup", type=int, default=10, help="問い合わせごとの空回しの回数")
    p.add_argument("--starts", type=int, default=10, help="起点の人（shortest は 2 人の組）の数")
    p.add_argument("--min-depth", type=int, default=1)
    p.add_argument("--max-depth", type=int, default=3)
    p.add_argument("--rows", type=int, default=100_000)
    p.add_argument("--batch", type=int, default=1000)
    args = p.parse_args()

    my, neo = mysql_conn(), neo4j_session()
    # Neo4j は起動の直後だと、RETURN 1 でも暖まるまで数倍遅い。MySQL も同じだけ送ってそろえる
    for _ in range(WARMUP_PINGS):
        run_mysql(my, "SELECT 1", None)
        run_neo4j(neo, "RETURN 1", None)
    {"ping": bench_ping, "reach": bench_reach, "shortest": bench_shortest, "monthly": bench_monthly, "insert": bench_insert}[
        args.bench
    ](args, my, neo)


if __name__ == "__main__":
    main()
