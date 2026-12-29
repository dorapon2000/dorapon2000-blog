"""人工の SNS のフォロー関係を CSV に書き出す。

usage: python gen_data.py <人数> <1 人あたりのフォロー数>

data/ に users.csv と follows.csv を作る。フォロー先は自分以外から一様にランダムに選ぶ。
"""

import random
import sys
from datetime import datetime, timedelta
from pathlib import Path

SEED = 42
START = datetime(2020, 1, 1)
SECONDS = int((datetime(2026, 1, 1) - START).total_seconds())


def main() -> None:
    n_users, n_follows = int(sys.argv[1]), int(sys.argv[2])
    rng = random.Random(SEED)
    out = Path(__file__).parent / "data"
    out.mkdir(exist_ok=True)

    with open(out / "users.csv", "w") as f:
        for i in range(1, n_users + 1):
            f.write(f"{i},user{i}\n")

    with open(out / "follows.csv", "w") as f:
        for follower in range(1, n_users + 1):
            followees = rng.sample(range(1, n_users + 1), n_follows + 1)
            for followee in [x for x in followees if x != follower][:n_follows]:
                created_at = START + timedelta(seconds=rng.randrange(SECONDS))
                f.write(f"{follower},{followee},{created_at:%Y-%m-%dT%H:%M:%S}\n")


if __name__ == "__main__":
    main()
