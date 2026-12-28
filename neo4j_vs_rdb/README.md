# Abstract

「Neo4j で遊ぶ」の検証コードです。

人工の SNS のフォロー関係を MySQL と Neo4j の両方に入れ、同じ問い合わせの時間を比べます。

| 検証 | 内容 |
| --- | --- |
| `ping` | 何もしない問い合わせ（`SELECT 1` / `RETURN 1`）。通信とドライバーの分の時間 |
| `reach` | ある人から 1〜N ホップのフォローでたどれる人数 |
| `shortest` | 2 人のあいだの最短経路の長さ。MySQL は WITH RECURSIVE と、アプリケーションで両側から探す書き方の 2 通り |
| `monthly` | 月ごとのフォロー数 |
| `insert` | フォローの INSERT |

# Requirements

- Docker と Docker Compose
- Python 3
- ディスクの空き 5GB（100 万人のとき）

macOS 15.8.1、Docker 29.10.1（CPU 8 個、メモリー 8GB）、Python 3.15.2 で確かめました。

# Setup

```sh
cd neo4j_vs_rdb
python3 -m venv .venv
.venv/bin/pip install pymysql neo4j
docker compose up -d --wait
```

# Usage

## データを入れる

```sh
./load.sh <人数> <1 人あたりのフォロー数>
```

`gen_data.py` で `data/` に CSV を作り、MySQL と Neo4j の両方に入れ直します。フォロー先は、自分以外から一様にランダムに選びます。

- MySQL は `sql/schema.sql` でテーブルを作り、`LOAD DATA INFILE` で入れます。
- Neo4j は `neo4j-admin database import` で入れます。DB を止めて入れる方法なので、`load.sh` の中で Neo4j のコンテナを止めてから入れ、起動し直します。

## 測る

```sh
.venv/bin/python bench.py <検証> [オプション]
```

| オプション | 既定値 | 意味 |
| --- | --- | --- |
| `--runs` | 10 | 空回しの後に測る回数 |
| `--warmup` | 10 | 問い合わせごとの空回しの回数 |
| `--starts` | 10 | 起点の人の数。`shortest` では 2 人の組の数 |
| `--min-depth` | 1 | `reach` でたどるホップ数の下限 |
| `--max-depth` | 3 | `reach` でたどるホップ数の上限。`shortest` では MySQL の再帰の上限 |
| `--rows` | 100000 | `insert` で入れる件数 |
| `--batch` | 1000 | `insert` で 1 回の問い合わせに入れる件数 |

- Neo4j は起動の直後だと、何もしない問い合わせでも暖まるまで数倍遅いです。そのため `bench.py` は、測る前に `SELECT 1` と `RETURN 1` を 1,000 回ずつ送ります。
- 時間は、クライアントで問い合わせを送ってから、結果を受け取り終わるまでです。通信の時間を含みます。
- 起点の人は固定のシードで選びます。起点ごとに中央値を取り、その中央値・最小・最大を出します。
- 問い合わせは 60 秒で打ち切ります。
- `insert` は、1 つのトランザクションで入れて COMMIT するまでを測り、測った後に入れた行を消します。入れる行は `created_at` がどれも 2026-01-01 です。途中で止めて行が残ったら、これを目印に消せます。

記事では次を実行しました。結果は `results/` にあります。

1 万人（`results/10000.txt`、全体で 10 分ほど）:

```sh
./load.sh 10000 20
.venv/bin/python bench.py ping --runs 50
.venv/bin/python bench.py reach --max-depth 4
.venv/bin/python bench.py shortest --max-depth 6
.venv/bin/python bench.py monthly
.venv/bin/python bench.py insert --runs 5 --warmup 1
```

100 万人（`results/1000000.txt`）。`load.sh` に 8 分ほどかかります（`results/load_1000000.txt`）。MySQL で 1 回に数十秒かかる問い合わせと INSERT は、回数と空回しを減らしています。

```sh
./load.sh 1000000 20
.venv/bin/python bench.py ping --runs 50
.venv/bin/python bench.py reach --max-depth 4
.venv/bin/python bench.py reach --min-depth 5 --max-depth 5 --runs 3 --starts 5 --warmup 1
.venv/bin/python bench.py shortest --max-depth 6
.venv/bin/python bench.py shortest --max-depth 5 --runs 1 --warmup 1
.venv/bin/python bench.py monthly --runs 5 --warmup 1
.venv/bin/python bench.py insert --runs 5 --warmup 1
```

`my.cnf` の `innodb_buffer_pool_size` と、`compose.yaml` の Neo4j のページキャッシュは、どちらも 2GB にしています。100 万人のデータが、どちらもメモリーに乗る大きさです。
