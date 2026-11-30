# Supabase Migrations

SQL files committed to `supabase/migrations/` are automatically applied to production Supabase (`uljutxoijtvtcxvatqso`) when merged to `main` via [`.github/workflows/supabase-migrations.yml`](../../.github/workflows/supabase-migrations.yml).

Legacy manual SQL files in the repo-root `migrations/` directory are left untouched as an archive and are **not** executed by this workflow.

## One-time GitHub setup

Add two repository secrets under **Settings → Secrets and variables → Actions**:

1. **`SUPABASE_ACCESS_TOKEN`** — Personal access token from [Supabase Account → Access Tokens](https://supabase.com/dashboard/account/tokens).
2. **`SUPABASE_DB_PASSWORD`** — The Postgres database password for project `uljutxoijtvtcxvatqso`.

Once added, run **Actions → Supabase Migrations → Run workflow** with `dry_run: true` to verify connectivity without modifying production.

## Adding a migration

1. Name the file with a 14-digit UTC timestamp and lowercase slug:
   ```text
   supabase/migrations/20261130120000_short_description.sql
   ```
   (Or run `supabase migration new short_description`.)
2. **Omit top-level `BEGIN;` / `COMMIT;`** — `supabase db push` wraps each migration file in a transaction automatically. (PL/pgSQL `BEGIN ... END;` inside `$$` blocks is fine.)
3. **Never edit, rename, or delete a merged migration** — Supabase tracks applied versions in `supabase_migrations.schema_migrations`. Always add a new timestamped migration for fixes.
4. **Keep rollback scripts out of `supabase/migrations/`** — Supabase CLI executes every `.sql` file in this directory. Store optional manual rollback files in `migrations/` instead.

On pull requests touching `supabase/migrations/`, CI validates naming, immutability, timestamp order, and SQL transaction rules via `scripts/check-migrations.mjs`, and runs `supabase db push --remote --dry-run` to preview what will apply on merge.
