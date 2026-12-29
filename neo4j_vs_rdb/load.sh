#!/bin/bash
# usage: ./load.sh <人数> <1 人あたりのフォロー数>
# データを作り、MySQL と Neo4j の両方に入れ直す。
set -euo pipefail
cd "$(dirname "$0")"

.venv/bin/python gen_data.py "$1" "$2"
echo 'id:ID,name' >| data/users_header.csv
echo ':START_ID,:END_ID,created_at:localdatetime' >| data/follows_header.csv

docker compose up -d --wait mysql
time docker compose exec -T mysql mysql bench < sql/schema.sql

docker compose stop neo4j
time docker compose run --rm --no-deps neo4j neo4j-admin database import full neo4j \
  --overwrite-destination --id-type=integer \
  --nodes=User=/import/users_header.csv,/import/users.csv \
  --relationships=FOLLOWS=/import/follows_header.csv,/import/follows.csv
docker compose up -d --wait neo4j
docker compose exec -T neo4j cypher-shell \
  'CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE; CALL db.awaitIndexes();'
