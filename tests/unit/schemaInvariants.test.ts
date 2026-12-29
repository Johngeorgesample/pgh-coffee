import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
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

const INVALID_COLUMNS: ReadonlyMap<string, readonly string[]> = new Map([
  ['shops', ['id', 'slug']],
  ['shop_hours', ['shop_id']],
  ['shop_hours_meta', ['shop_id']],
  ['shop_hours_updated', ['shop_id']],
])
const COLUMN_METHODS = new Set([
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'likeAllOf', 'likeAnyOf',
  'ilikeAllOf', 'ilikeAnyOf', 'is', 'isDistinct', 'in', 'contains', 'containedBy',
  'rangeGt', 'rangeGte', 'rangeLt', 'rangeLte', 'rangeAdjacent', 'overlaps',
  'textSearch', 'not', 'filter', 'order',
])

// Split only top-level fields: an embedded relation can use its own id or slug.
function selectedColumns(projection: string): string[] {
  const fields = ['']
  let depth = 0
  for (const token of projection.match(/"[^"]*"|[(),]|[^"(),]+/g) ?? []) {
    if (token === ',' && depth === 0) fields.push('')
    else fields[fields.length - 1] += token
    if (token === '(') depth++
    if (token === ')') depth--
  }

  return fields.flatMap((field) => {
    const match = field.trim().match(/^(?:(?:\w+|"[^"]+")\s*:(?!:)\s*)?(?:"([^"]+)"|(\w+))([\s\S]*)$/)
    if (!match || /^\s*[(!]/.test(match[3])) return []
    return [match[1] ?? match[2]]
  })
}

function findInvalidColumns(path: string, source: string): string[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const offenders: string[] = []

  function visit(node: ts.Node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === 'from') {
      const [relation] = node.arguments
      if (relation && ts.isStringLiteralLike(relation)) {
        const invalidColumns = INVALID_COLUMNS.get(relation.text)
        let call = node
        while (invalidColumns && ts.isPropertyAccessExpression(call.parent) &&
               call.parent.expression === call && ts.isCallExpression(call.parent.parent) &&
               call.parent.parent.expression === call.parent) {
          const method = call.parent.name.text
          call = call.parent.parent
          const [arg, options] = call.arguments
          if (!arg || !ts.isStringLiteralLike(arg)) continue
          // An explicit related-table order does not target the root relation.
          if (method === 'order' && options && ts.isObjectLiteralExpression(options) &&
              options.properties.some(({ name }) => name &&
                (ts.isIdentifier(name) || ts.isStringLiteral(name)) &&
                ['referencedTable', 'foreignTable'].includes(name.text))) continue
          const columns = method === 'select' ? selectedColumns(arg.text) :
            COLUMN_METHODS.has(method) ? [arg.text] : []
          for (const column of columns) {
            if (!invalidColumns.includes(column)) continue
            const { line } = file.getLineAndCharacterOfPosition(arg.getStart(file))
            offenders.push(`${path}:${line + 1}: ${relation.text}.${column} in .${method}()`)
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(file)
  return offenders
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

  it('flags nonexistent columns in projections, including aliased fields', () => {
    expect(findInvalidColumns('sample.ts', `
      db.from( 'shops' ).select(\`uuid, id, permalink:slug\`)
      db.from('shop_hours').select('"shop_id", day_of_week')
    `)).toEqual([
      'sample.ts:2: shops.id in .select()',
      'sample.ts:2: shops.slug in .select()',
      'sample.ts:3: shop_hours.shop_id in .select()',
    ])
  })

  it('checks filters after long projections and does not cross into a different query', () => {
    expect(findInvalidColumns('sample.ts', `
      db.from('shops')
        .select('${'uuid, '.repeat(60)}name')
        .eq('id', value)
      db.from('shops').select('uuid')
      db.from('companies').eq('id', companyId)
    `)).toEqual(['sample.ts:4: shops.id in .eq()'])
  })

  it('does not mistake aliases or embedded columns for columns of the queried relation', () => {
    expect(findInvalidColumns('sample.ts', `
      db.from('shops')
        .select('id:uuid, uuid::text, company:companies(id, slug)')
        .order('id', { referencedTable: 'company' })
    `)).toEqual([])
  })

  it('queries use uuid for shops and shop_uuid for hours', () => {
    const offenders = files.flatMap((file) =>
      findInvalidColumns(relative(ROOT, file), readFileSync(file, 'utf8')),
    )
    expect(
      offenders,
      'Use "uuid" for shops and "shop_uuid" for hours. Derive shop slugs via buildShopSlug.\n' +
        offenders.map((offender) => `  - ${offender}`).join('\n'),
    ).toEqual([])
  })
})
