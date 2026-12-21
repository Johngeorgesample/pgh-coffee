#!/usr/bin/env node
/**
 * Validates `supabase/migrations/*.sql` before CI deploys them via `supabase db push`.
 *
 * Usage:
 *   node scripts/check-migrations.mjs                  # validate filenames + SQL rules
 *   node scripts/check-migrations.mjs --base origin/main  # also enforce immutability + timestamp order vs base
 */

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  findDuplicateTimestamps,
  findForbiddenTransactionStatements,
  validateMigrationDiff,
  validateMigrationFilename,
  validateTimestampOrder,
} from './lib/migrations.mjs'

const MIGRATIONS_DIR = 'supabase/migrations'

function parseBaseArg(argv) {
  const idx = argv.indexOf('--base')
  if (idx === -1) return null
  return argv[idx + 1] ?? null
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' })
}

const baseRef = parseBaseArg(process.argv.slice(2))
const errors = []

const sqlFiles = existsSync(MIGRATIONS_DIR)
  ? readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort()
  : []

for (const filename of sqlFiles) {
  const nameCheck = validateMigrationFilename(filename)
  if (!nameCheck.ok) {
    errors.push(nameCheck.error)
  }

  const contents = readFileSync(join(MIGRATIONS_DIR, filename), 'utf8')
  if (!contents.trim()) {
    errors.push(`${filename}: migration file is empty`)
    continue
  }

  let forbidden
  try {
    forbidden = await findForbiddenTransactionStatements(contents)
  } catch (err) {
    errors.push(`${filename}: SQL does not parse (${err.message})`)
    continue
  }
  if (forbidden.length > 0) {
    errors.push(
      `${filename}: remove explicit transaction control (${[...new Set(forbidden)].join(', ')}); supabase db push wraps each migration in a transaction`,
    )
  }
}

errors.push(...findDuplicateTimestamps(sqlFiles))

if (baseRef) {
  const diffOutput = git([
    'diff',
    '--name-status',
    `${baseRef}...HEAD`,
    '--',
    MIGRATIONS_DIR,
  ])
  const diffCheck = validateMigrationDiff(diffOutput.split('\n'))
  errors.push(...diffCheck.errors)

  if (diffCheck.added.length > 0) {
    let baseFiles = []
    try {
      baseFiles = git(['ls-tree', '--name-only', baseRef, `${MIGRATIONS_DIR}/`])
        .split('\n')
        .filter((p) => p.endsWith('.sql'))
        .map((p) => p.split('/').pop())
    } catch {
      // Base ref may not have `supabase/migrations/` yet on the initial PR.
      baseFiles = []
    }

    const orderCheck = validateTimestampOrder(baseFiles, diffCheck.added)
    errors.push(...orderCheck.errors)
  }
}

if (errors.length > 0) {
  console.error('Supabase migration checks failed:')
  for (const err of errors) {
    console.error(`  - ${err}`)
  }
  process.exit(1)
}

console.log(
  `Supabase migration checks passed (${sqlFiles.length} migration file${sqlFiles.length === 1 ? '' : 's'}).`,
)
