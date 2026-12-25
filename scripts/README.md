# scripts

## crawl-hours.mjs

Bootstraps / refreshes shop opening hours from the Google Places API (New) and
writes a reviewable SQL file. It is **read-only against the database** — it only
emits SQL for you to review and apply by hand.

### Run

```bash
npm run hours                          # all shops, writes the files below
npm run -s hours -- <uuid> > shop.sql  # one shop, prints its SQL to stdout
```

Go through `npm run hours` rather than `node scripts/crawl-hours.mjs`: the npm
script runs the preflight check first, which catches a too-old node before the
crawl spends money on Google Places calls.

### Prerequisites (all read from `.env.local`)

- `GOOGLE_MAPS_API_KEY` — a key with **Places API (New)** enabled.
- `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_ANON_KEY`
  (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) — used to pull the current shop list
  (public `SELECT` on `shops`).

### What it does

1. Fetches all shops from Supabase.
2. For each shop: Text Search → picks the **nearest name-matching** candidate
   (not Google's relevance-ranked first result — that breaks duplicate-named
   chains) → confidence gate → Place Details → parses regular weekly hours.
3. For a full crawl, writes:
   - `migrations/hours-backfill.sql` — per-shop `DELETE`+`INSERT` blocks
     (idempotent), the schema (`CREATE TABLE IF NOT EXISTS`), verification
     queries, and a "NEEDS MANUAL REVIEW" list.
   - `migrations/hours-backfill-results.json` — raw per-shop results.

Both outputs are **gitignored**. Google Places hours are 30-day-max cached
content under the Maps Platform terms and must not be committed; re-run this
script to regenerate them. The committed schema lives in
`migrations/hours-schema.sql`.

### Notes

- Day-of-week is `0=Sunday .. 6=Saturday` (matches the Places API and
  `Date.getDay()`); times are local Pittsburgh wall-clock.
- Shops whose `shop_hours_meta.source` is `manual`/`shop_submitted` are
  protected by SQL guards in the generated blocks and never overwritten.
- Review the match distances and the manual-review list before applying.

## test-migration.sh & test-db.sql

Spins up a throwaway local Postgres instance seeded with a minimal Supabase
fixture (`scripts/test-db.sql`: `anon`/`authenticated`/`service_role` roles,
`auth.users`, `auth.uid()`, `auth.role()`, default RLS-gated privileges, and
baseline `public` tables) and applies one or more SQL files with
`ON_ERROR_STOP=1`.

The Unix socket lives in a short `mktemp -d /tmp/pgh-pg.XXXXXX` directory so
`pg_ctl` never hits macOS's 103-byte socket path limit, and the server binds
socket-only (`-h ''`) and tears itself down on exit.

### Run

```bash
# Test a migration and its rollback
scripts/test-migration.sh migrations/my-change.sql migrations/my-change-rollback.sql

# Run inline assertions after applying a migration
scripts/test-migration.sh migrations/my-change.sql -c "
  BEGIN;
  SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
  SET LOCAL ROLE authenticated;
  SELECT auth.uid();
  ROLLBACK;
"

# Drop into an interactive psql shell against the migrated fixture
scripts/test-migration.sh migrations/my-change.sql --shell
```

### Prerequisites

Local PostgreSQL CLI tools (`initdb`, `pg_ctl`, `psql`), e.g. `brew install postgresql`.
