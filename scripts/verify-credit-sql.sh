#!/usr/bin/env bash
# Runs the credit ledger migrations against a throwaway Postgres and checks what they do.
#
# The unit tests read the SQL as text; this runs it. A policy that is OR'ed away, a trigger that
# charges twice, a repair that forgets its founder check: none of those show up in a regex, and
# all of them cost money. Skipped when Docker is unavailable, so it never blocks a machine that
# cannot run it.
#
#   bash scripts/verify-credit-sql.sh
#
set -euo pipefail

cd "$(dirname "$0")/.."

CONTAINER=cosy-credit-sql-check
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
  tests/sql/00_prereqs.sql \
  supabase/migrations/20261214000000_lesson_credits.sql \
  supabase/migrations/20261214010000_charge_completed_lessons.sql \
  supabase/migrations/20261214020000_lesson_outcomes.sql \
  supabase/migrations/20261214030000_charge_absences.sql \
  tests/sql/30_scenarios.sql \
  tests/sql/40_rls.sql
do
  docker cp "$file" "$CONTAINER:/tmp/$(basename "$file")" >/dev/null
done

echo "creating the tables these migrations depend on..."
run 00_prereqs.sql >/dev/null

echo "applying the migrations..."
run 20261214000000_lesson_credits.sql >/dev/null
run 20261214010000_charge_completed_lessons.sql >/dev/null
run 20261214020000_lesson_outcomes.sql >/dev/null
run 20261214030000_charge_absences.sql >/dev/null

echo "checking what the outcomes, the trigger and the repair actually do..."
run 30_scenarios.sql | grep -q "all scenarios passed" || { echo "scenario checks failed"; exit 1; }
echo "  ok"

echo "checking who may read and write the ledger..."
run 40_rls.sql | grep -q "rls checks passed" || { echo "row-level security checks failed"; exit 1; }
echo "  ok"

echo "SQL checks passed."
