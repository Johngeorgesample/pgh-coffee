/**
 * Pure validation helpers for Supabase SQL migrations under `supabase/migrations/`.
 *
 * Supabase CLI applies files in lexicographical order by 14-digit UTC timestamp
 * (`YYYYMMDDHHMMSS_name.sql`), wraps each migration in a transaction, and tracks
 * applied versions in `supabase_migrations.schema_migrations`.
 */

import { parse } from 'libpg-query'

const MIGRATION_FILENAME_RE = /^(\d{14})_[a-z0-9][a-z0-9_-]*\.sql$/

export function validateMigrationFilename(filename) {
  if (!filename.endsWith('.sql')) return { ok: true, timestamp: null }

  if (filename.includes('rollback')) {
    return {
      ok: false,
      error: `${filename}: rollback files must not live in supabase/migrations/ (Supabase CLI executes every .sql file in this directory)`,
    }
  }

  const match = filename.match(MIGRATION_FILENAME_RE)
  if (!match) {
    return {
      ok: false,
      error: `${filename}: expected YYYYMMDDHHMMSS_short_name.sql (14-digit UTC timestamp + lowercase slug)`,
    }
  }

  return { ok: true, timestamp: match[1] }
}

const ALLOWED_TRANSACTION_KINDS = new Set(['SAVEPOINT', 'RELEASE', 'ROLLBACK_TO'])

export async function findForbiddenTransactionStatements(sql) {
  const { stmts = [] } = await parse(sql)
  return stmts
    .map(({ stmt }) => stmt.TransactionStmt?.kind.replace('TRANS_STMT_', ''))
    .filter((kind) => kind && !ALLOWED_TRANSACTION_KINDS.has(kind))
}

/**
 * Validates `git diff --name-status` lines for `supabase/migrations/*.sql`.
 * Already-merged migrations are immutable: only newly Added (`A`) files are allowed.
 */
export function validateMigrationDiff(diffLines) {
  const errors = []
  const added = []

  for (const rawLine of diffLines) {
    const line = rawLine.trim()
    if (!line) continue
    const parts = line.split(/\t+/)
    const status = parts[0]
    const filePath = parts.slice(1).find((p) => p.endsWith('.sql'))

    if (!filePath) continue

    if (status === 'A') {
      added.push(filePath.split('/').pop())
    } else {
      errors.push(
        `${filePath}: cannot modify, rename, or delete an existing migration (${status}); add a new timestamped migration instead`,
      )
    }
  }

  return { ok: errors.length === 0, errors, added }
}

/**
 * Ensures newly added migrations sort strictly after the newest migration already
 * on the base branch so `supabase db push` does not fail with out-of-order history.
 */
export function findDuplicateTimestamps(filenames) {
  const seen = new Map()
  const errors = []
  for (const file of filenames) {
    const ts = file.match(MIGRATION_FILENAME_RE)?.[1]
    if (!ts) continue
    if (seen.has(ts)) errors.push(`${file}: timestamp ${ts} is already used by ${seen.get(ts)}`)
    else seen.set(ts, file)
  }
  return errors
}

export function validateTimestampOrder(existingFilenames, addedFilenames) {
  const errors = []
  const existingTimestamps = existingFilenames
    .map((f) => f.match(MIGRATION_FILENAME_RE)?.[1])
    .filter(Boolean)
    .sort()

  const latestExisting = existingTimestamps.at(-1)
  if (!latestExisting) return { ok: true, errors }

  for (const file of addedFilenames) {
    const ts = file.match(MIGRATION_FILENAME_RE)?.[1]
    if (!ts) continue
    if (ts <= latestExisting) {
      errors.push(
        `${file}: timestamp ${ts} must be newer than the latest merged migration (${latestExisting})`,
      )
    }
  }

  return { ok: errors.length === 0, errors }
}
