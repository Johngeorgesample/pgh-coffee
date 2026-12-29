import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const SCAN_DIR = join(ROOT, 'app')
const FIRST_PERSON_PLURAL = /\b(?:we|we're|we've|we'll|we'd|we’re|we’ve|we’ll|we’d|our|ours)\b/i
const US_PRONOUN = /\b[Uu]s\b/
const COPY_PROPS = new Set([
  'alt', 'aria-description', 'aria-label', 'body', 'caption', 'children', 'description',
  'heading', 'label', 'message', 'placeholder', 'subtitle', 'text', 'title',
])

const hasFirstPersonPlural = (text: string) => FIRST_PERSON_PLURAL.test(text) || US_PRONOUN.test(text)

const decodeEntities = (text: string) =>
  text.replace(/&apos;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')

const tsxFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return tsxFiles(full)
    return entry.endsWith('.tsx') ? [full] : []
  })

// Follow expressions that render text, not arbitrary strings passed to functions.
function renderedStrings(expression: ts.Expression): string[] {
  if (ts.isStringLiteralLike(expression)) return [expression.text]
  if (ts.isParenthesizedExpression(expression)) return renderedStrings(expression.expression)
  if (ts.isTemplateExpression(expression)) {
    return [expression.head.text, ...expression.templateSpans.map((span) => span.literal.text)]
  }
  if (ts.isConditionalExpression(expression)) {
    return [...renderedStrings(expression.whenTrue), ...renderedStrings(expression.whenFalse)]
  }
  if (ts.isBinaryExpression(expression)) {
    switch (expression.operatorToken.kind) {
      case ts.SyntaxKind.AmpersandAmpersandToken:
        return renderedStrings(expression.right)
      case ts.SyntaxKind.BarBarToken:
      case ts.SyntaxKind.QuestionQuestionToken:
      case ts.SyntaxKind.PlusToken:
        return [...renderedStrings(expression.left), ...renderedStrings(expression.right)]
    }
  }
  return []
}

const findFirstPersonPluralCopy = (filePath: string, sourceText: string): string[] => {
  const sf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const hits: string[] = []

  const check = (node: ts.Node, copy: string) => {
    const text = copy.replace(/\s+/g, ' ').trim()
    if (hasFirstPersonPlural(text)) {
      const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
      hits.push(`${filePath}:${line + 1}: "${text}"`)
    }
  }

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      check(node, decodeEntities(node.getText(sf)))
    } else if (ts.isJsxAttribute(node) && COPY_PROPS.has(node.name.getText(sf)) &&
               node.initializer && ts.isStringLiteral(node.initializer)) {
      check(node.initializer, decodeEntities(node.initializer.text))
    } else if (ts.isJsxExpression(node) && node.expression &&
               (!ts.isJsxAttribute(node.parent) || COPY_PROPS.has(node.parent.name.getText(sf)))) {
      for (const text of renderedStrings(node.expression)) check(node, text)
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

  it('flags literal and expression-based copy props', () => {
    const sample = `<EmptyCard title="We're out of coffee" body={\`Check our hours, \${name}\`} />`
    expect(findFirstPersonPluralCopy('sample.tsx', sample)).toHaveLength(2)
  })

  it('flags strings rendered directly or conditionally as children', () => {
    const sample = `<p>{'Tell us'}{open ? 'We are open' : 'Closed'}{help && 'See our menu'}</p>`
    expect(findFirstPersonPluralCopy('sample.tsx', sample)).toHaveLength(3)
  })

  it('ignores call arguments and machine-readable props', () => {
    const sample = `<p id="about-us" title={d.toLocaleDateString('en-US')}>{format('our-hours')}</p>`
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
