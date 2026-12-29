import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const SCAN_DIR = join(ROOT, 'app')
const FIRST_PERSON_PLURAL = /\b(?:we|we're|we've|we'll|we'd|we’re|we’ve|we’ll|we’d|our|ours)\b/i
const US_PRONOUN = /\b[Uu]s\b/

const hasFirstPersonPlural = (text: string) => FIRST_PERSON_PLURAL.test(text) || US_PRONOUN.test(text)

const decodeEntities = (text: string) =>
  text.replace(/&apos;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')

const tsxFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return tsxFiles(full)
    return entry.endsWith('.tsx') ? [full] : []
  })

export const findFirstPersonPluralCopy = (filePath: string, sourceText: string): string[] => {
  const sf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const hits: string[] = []

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      const text = decodeEntities(node.getText(sf)).replace(/\s+/g, ' ').trim()
      if (hasFirstPersonPlural(text)) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
        hits.push(`${filePath}:${line + 1}: "${text}"`)
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  return hits
}

describe('solo-project site voice invariant', () => {
  it('flags first-person plural copy in JSX text', () => {
    const sample = `export function Empty() { return <p>We don&apos;t have hours on file yet.</p> }`
    expect(findFirstPersonPluralCopy('sample.tsx', sample)).toHaveLength(1)
  })

  it('distinguishes the pronoun "us" from the country "US"', () => {
    expect(findFirstPersonPluralCopy('sample.tsx', '<p>Tell us about it</p>')).toHaveLength(1)
    expect(findFirstPersonPluralCopy('sample.tsx', '<p>Shipping across the US</p>')).toEqual([])
  })

  it('ignores code expressions like locale strings', () => {
    const sample = `export function DateLabel({ d }: { d: Date }) { return <p>{d.toLocaleDateString('en-US')}</p> }`
    expect(findFirstPersonPluralCopy('sample.tsx', sample)).toEqual([])
  })

  it('app/**/*.tsx JSX copy avoids first-person plural ("we"/"our"/"us")', () => {
    const offenders = tsxFiles(SCAN_DIR).flatMap((file) =>
      findFirstPersonPluralCopy(file.replace(ROOT + '/', ''), readFileSync(file, 'utf8')),
    )

    expect(
      offenders,
      'pgh.coffee is a solo project; avoid first-person plural ("we"/"our"/"us") in UI copy:\n' +
        offenders.map((h) => `  - ${h}`).join('\n'),
    ).toEqual([])
  })
})
