#!/bin/sh
# 使い方: ./run.sh <sql_mode> <SQL ファイル>...
# sql_mode に default を渡すと、サーバーのデフォルトの sql_mode のまま実行する。
set -eu
mode=$1
shift
if [ "$mode" = default ]; then
  set_mode=''
else
  set_mode="SET SESSION sql_mode = '$mode';"
fi
for f in "$@"; do
  echo "-- $f"
  { echo "$set_mode SELECT @@SESSION.sql_mode;"; cat "$f"; } \
    | docker compose exec -T mysql mysql -uroot strict --table --show-warnings -vv --force --unbuffered 2>&1 \
    | grep -v -e '^Bye$' -e '^--------------$' || true
done
