#!/usr/bin/env bash
# Runs the homework/recap migrations against a throwaway Postgres and checks what they do.
#
# The unit tests read this SQL as text; this runs it. A trigger that fires on the wrong status,
# a backfill that skips the rows it was written for, a recap that links another student's work:
# none of those show up in a regex. Skipped when Docker is unavailable, so it never blocks a
# machine that cannot run it.
#
#   bash scripts/verify-homework-sql.sh
#
set -euo pipefail

cd "$(dirname "$0")/.."

CONTAINER=cosy-homework-sql-check
IMAGE=postgres:16-alpine

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is not installed; skipping the SQL check."
  exit 0
fi
if ! docker info >/dev/null 2>&1; then
  echo "docker is not running; skipping the SQL check."
  exit 0
fi

cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

cleanup
docker run -d --name "$CONTAINER" \
  -e POSTGRES_PASSWORD=cosy -e POSTGRES_DB=cosy "$IMAGE" >/dev/null

echo "waiting for postgres..."
for _ in $(seq 1 60); do
  if docker exec "$CONTAINER" pg_isready -q; then break; fi
  sleep 1
done

run() {
  docker exec -e PGOPTIONS=--client-min-messages=warning \
    "$CONTAINER" psql -U postgres -d cosy -q -v ON_ERROR_STOP=1 -f "/tmp/$1" </dev/null
}

for file in \
  tests/sql/00_prereqs_homework.sql \
  tests/sql/20_legacy_before_migrations.sql \
  supabase/migrations/20261214090000_homework_review_reaches_the_student.sql \
  supabase/migrations/20261214091000_recap_names_the_homework_it_answers.sql \
  tests/sql/30_homework_scenarios.sql
do
  docker cp "$file" "$CONTAINER:/tmp/$(basename "$file")" >/dev/null
done

echo "creating the tables these migrations depend on..."
run 00_prereqs_homework.sql >/dev/null

echo "seeding work that was graded and recaps written before the migrations..."
run 20_legacy_before_migrations.sql >/dev/null

echo "applying the migrations..."
run 20261214090000_homework_review_reaches_the_student.sql >/dev/null
run 20261214091000_recap_names_the_homework_it_answers.sql >/dev/null

echo "checking what the trigger, the backfill and the student's list actually do..."
run 30_homework_scenarios.sql | grep -q "homework checks passed" || { echo "scenario checks failed"; exit 1; }
echo "  ok"

echo "SQL checks passed."
