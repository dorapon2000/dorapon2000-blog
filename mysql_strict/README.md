# Abstract

「MySQL の INSERT で値が黙って書き換わるケース」の検証コードです。

`sql/` の SQL ファイルを、sql_mode を変えて実行します。ファイルの番号は記事の罠の番号と同じです。

| 記事での呼び名 | `run.sh` に渡す sql_mode |
| --- | --- |
| 古いデフォルト（5.7.5 より前のデフォルト） | `NO_ENGINE_SUBSTITUTION` |
| 8.4 のデフォルト | `default`（サーバーのデフォルトのまま） |

# Requirements

- Docker と Docker Compose

macOS 15.8.1、Docker 29.10.1 で確かめました。

# Setup

```sh
cd mysql_strict
docker compose up -d --wait
```

# Usage

```sh
./run.sh <sql_mode> <SQL ファイル>...
```

SQL ファイルごとに、セッションの sql_mode を引数の値にしてから実行し、実行した文と結果、警告を表示します。`default` を渡すと、サーバーのデフォルトの sql_mode のまま実行します。エラーになっても次の文に進みます。

記事では次の 2 つを実行しました。結果は `results/` にあります。

```sh
./run.sh NO_ENGINE_SUBSTITUTION sql/*.sql > results/old_default.txt
./run.sh default sql/*.sql > results/default.txt
```

罠 11 の引用に出てくる `PAD_CHAR_TO_FULL_LENGTH` を付けると、CHAR の値は末尾のスペースを消さず、指定した長さのまま取り出されます。記事には載せていませんが、結果は `results/pad_char_to_full_length.txt` にあります。

```sh
./run.sh PAD_CHAR_TO_FULL_LENGTH sql/11_char.sql > results/pad_char_to_full_length.txt
```

# Cleanup

```sh
docker compose down
```
