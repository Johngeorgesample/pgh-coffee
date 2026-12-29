import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const SCAN_DIRS = ['app', 'lib', 'netlify']
const FIXTURE_SQL = join(ROOT, 'scripts', 'test-db.sql')

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return sourceFiles(full)
    return /\.(ts|tsx)$/.test(entry) ? [full] : []
  })

const getDefinedRelations = (): Set<string> => {
  const sql = readFileSync(FIXTURE_SQL, 'utf8')
  const relations = new Set<string>()
  const pattern = /CREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE(?:\s+IF\s+NOT\s+EXISTS)?|VIEW)\s+([a-z_][a-z0-9_]*)\b/gi
  for (const match of Array.from(sql.matchAll(pattern))) {
    relations.add(match[1])
  }
  return relations
}

const getQueryChains = (src: string, table: string): string[] => {
  const chains: string[] = []
  const start = new RegExp(`\\.from\\(['"]${table}['"]\\)`, 'g')
  for (const match of Array.from(src.matchAll(start))) {
    const slice = src.slice(match.index, match.index + 320)
    const endIdx = slice.search(/;|\n\s*\n|(?<!^)\.from\(\s*['"]/)
    chains.push(endIdx === -1 ? slice : slice.slice(0, endIdx))
  }
  return chains
}

describe('database schema query invariants', () => {
  const relations = getDefinedRelations()
  const files = SCAN_DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)))

  it('every .from() relation in application code exists in scripts/test-db.sql', () => {
    const unknown: string[] = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      for (const match of Array.from(src.matchAll(/\.from\(\s*['"]([a-z0-9_]+)['"]\s*\)/g))) {
        const rel = match[1]
        if (!relations.has(rel)) {
          unknown.push(`${file.replace(ROOT + '/', '')}: .from('${rel}')`)
        }
      }
    }
    expect(
      unknown,
      'Unknown Supabase table/view (check singular names like "roaster" or add the relation to scripts/test-db.sql):\n' +
        unknown.map((u) => `  - ${u}`).join('\n'),
    ).toEqual([])
  })

  it('shops queries use uuid (never id or slug)', () => {
    const offenders: string[] = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      for (const chain of getQueryChains(src, 'shops')) {
        if (/\.(?:eq|in|neq|gte|lte)\(\s*['"](?:id|slug)['"]/.test(chain)) {
          offenders.push(file.replace(ROOT + '/', ''))
        }
      }
    }
    expect(
      offenders,
      'shops PK is "uuid" and there is no shops.slug column (derive slugs via buildShopSlug):',
    ).toEqual([])
  })

  it('shop_hours queries use shop_uuid (never shop_id)', () => {
    const offenders: string[] = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      for (const table of ['shop_hours', 'shop_hours_meta', 'shop_hours_updated']) {
        for (const chain of getQueryChains(src, table)) {
          if (/\.(?:eq|in|neq|order)\(\s*['"]shop_id['"]/.test(chain)) {
            offenders.push(`${file.replace(ROOT + '/', '')} (${table})`)
          }
        }
      }
    }
    expect(
      offenders,
      'shop_hours / shop_hours_meta / shop_hours_updated key on "shop_uuid", not "shop_id":',
    ).toEqual([])
  })
})
