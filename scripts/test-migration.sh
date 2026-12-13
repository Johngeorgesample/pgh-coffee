#!/usr/bin/env bash
# Spin up a throwaway local Postgres instance, seed scripts/test-db.sql, and
# apply one or more migration SQL files against it.
#
# Uses a short /tmp directory for the Unix socket so pg_ctl never trips
# macOS's 103-byte sun_path limit, and binds socket-only (-h '') so it never
# collides with a local Postgres port.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FIXTURE_SQL="$SCRIPT_DIR/test-db.sql"

usage() {
  cat <<'EOF'
Usage: scripts/test-migration.sh [options] [migration.sql ...]

Spins up a throwaway local Postgres cluster, loads scripts/test-db.sql, applies
each SQL file in order with ON_ERROR_STOP=1, and tears the cluster down on exit.

Options:
  -c <sql>    Run an inline SQL command after applying files (repeatable)
  --shell     Open an interactive psql session after applying files
  -h, --help  Show this help

Examples:
  scripts/test-migration.sh migrations/owners-schema.sql
  scripts/test-migration.sh migrations/owners-schema.sql migrations/owners-schema-rollback.sql
  scripts/test-migration.sh migrations/owners-schema.sql -c "SELECT is_shop_owner(gen_random_uuid());"
  scripts/test-migration.sh migrations/owners-schema.sql --shell
EOF
}

SQL_FILES=()
SQL_COMMANDS=()
OPEN_SHELL=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    -c)
      if [[ $# -lt 2 ]]; then
        echo "error: -c requires a SQL string argument" >&2
        exit 2
      fi
      SQL_COMMANDS+=("$2")
      shift 2
      ;;
    --shell)
      OPEN_SHELL=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    --)
      shift
      while [[ $# -gt 0 ]]; do
        SQL_FILES+=("$1")
        shift
      done
      ;;
    -*)
      echo "error: unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
    *)
      SQL_FILES+=("$1")
      shift
      ;;
  esac
done

for bin in initdb pg_ctl psql; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "error: '$bin' not found in PATH (install PostgreSQL, e.g. 'brew install postgresql')" >&2
    exit 1
  fi
done

for f in "${SQL_FILES[@]+"${SQL_FILES[@]}"}"; do
  if [[ ! -f "$f" ]]; then
    echo "error: SQL file not found: $f" >&2
    exit 1
  fi
done

# Keep the socket dir short under /tmp to stay well below macOS's 103-byte sun_path limit.
PG_TMPDIR="$(mktemp -d /tmp/pgh-pg.XXXXXX)"
PGDATA="$PG_TMPDIR/data"
PGLOG="$PG_TMPDIR/pg.log"

cleanup() {
  if [[ -f "$PGDATA/postmaster.pid" ]]; then
    pg_ctl -D "$PGDATA" -m immediate stop >/dev/null 2>&1 || true
  fi
  rm -rf "$PG_TMPDIR"
}
trap cleanup EXIT

initdb -D "$PGDATA" --auth=trust --no-locale --encoding=UTF8 >/dev/null

if ! pg_ctl -D "$PGDATA" -o "-k $PG_TMPDIR -h ''" -l "$PGLOG" start >/dev/null; then
  echo "error: pg_ctl failed to start; log follows:" >&2
  cat "$PGLOG" >&2
  exit 1
fi

psql -v ON_ERROR_STOP=1 -q -h "$PG_TMPDIR" -d postgres -f "$FIXTURE_SQL"

for f in "${SQL_FILES[@]+"${SQL_FILES[@]}"}"; do
  echo "Applying $f..."
  psql -v ON_ERROR_STOP=1 -q -h "$PG_TMPDIR" -d postgres -f "$f"
done

for cmd in "${SQL_COMMANDS[@]+"${SQL_COMMANDS[@]}"}"; do
  psql -v ON_ERROR_STOP=1 -h "$PG_TMPDIR" -d postgres -c "$cmd"
done

if [[ "$OPEN_SHELL" == true ]]; then
  psql -h "$PG_TMPDIR" -d postgres
fi
