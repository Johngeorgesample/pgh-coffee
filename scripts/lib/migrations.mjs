/**
 * Pure validation helpers for Supabase SQL migrations under `supabase/migrations/`.
 *
 * Supabase CLI applies files in lexicographical order by 14-digit UTC timestamp
 * (`YYYYMMDDHHMMSS_name.sql`), wraps each migration in a transaction, and tracks
 * applied versions in `supabase_migrations.schema_migrations`.
 */

const MIGRATION_FILENAME_RE = /^(\d{14})_[a-z0-9][a-z0-9_-]*\.sql$/

/**
 * Strips SQL comments (`-- ...` and `/* ... *\/`), double-quoted identifiers, single-quoted strings, and
 * dollar-quoted blocks (`$$...$$`, `$tag$...$tag$`) so keyword checks only inspect
 * top-level SQL statements and don't trip on PL/pgSQL function bodies or prose.
 */
export function stripSqlLiteralsAndComments(sql) {
  let out = ''
  let i = 0
  const n = sql.length

  while (i < n) {
    // Line comment: -- ...\n
    if (sql[i] === '-' && sql[i + 1] === '-') {
      while (i < n && sql[i] !== '\n') i++
      continue
    }

    // Block comment: /* ... */ (Postgres supports nesting)
    if (sql[i] === '/' && sql[i + 1] === '*') {
      let depth = 1
      i += 2
      while (i < n && depth > 0) {
        if (sql[i] === '/' && sql[i + 1] === '*') {
          depth++
          i += 2
        } else if (sql[i] === '*' && sql[i + 1] === '/') {
          depth--
          i += 2
        } else {
          i++
        }
      }
      out += ' '
      continue
    }

    if (sql[i] === '"') {
      i++
      while (i < n && !(sql[i] === '"' && sql[i + 1] !== '"')) i += sql[i] === '"' ? 2 : 1
      i++
      out += '""'
      continue
    }

    // Single-quoted string literal ('...' with '' escapes)
    if (sql[i] === "'") {
      const escapeString = /(?:^|[^A-Za-z0-9_])[Ee]$/.test(sql.slice(Math.max(0, i - 2), i))
      i++
      while (i < n) {
        if (escapeString && sql[i] === '\\') {
          i += 2
        } else if (sql[i] === "'" && sql[i + 1] === "'") {
          i += 2
        } else if (sql[i] === "'") {
          i++
          break
        } else {
          i++
        }
      }
      out += "''"
      continue
    }

    // Dollar-quoted string / PL/pgSQL body ($tag$...$tag$)
    if (sql[i] === '$') {
      const tagMatch = sql.slice(i).match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/)
      if (tagMatch) {
        const tag = tagMatch[0]
        const end = sql.indexOf(tag, i + tag.length)
        if (end !== -1) {
          i = end + tag.length
          out += ' '
          continue
        }
      }
    }

    out += sql[i]
    i++
  }

  return out
}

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

/**
 * Flags top-level transaction control statements (`BEGIN;`, `START TRANSACTION;`,
 * `COMMIT;`, `END;`, `ROLLBACK;`, `ABORT;`). Supabase CLI wraps each migration in a transaction
 * automatically, so explicit transaction blocks conflict with the runner.
 */
export function findForbiddenTransactionStatements(sql) {
  const cleaned = stripSqlLiteralsAndComments(sql)
  const matches = []
  const re = /(?:^|;)\s*(BEGIN|START\s+TRANSACTION|COMMIT|END|ROLLBACK|ABORT)\b/gi
  let m
  while ((m = re.exec(cleaned)) !== null) {
    matches.push(m[1].replace(/\s+/g, ' ').toUpperCase())
  }
  return matches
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
