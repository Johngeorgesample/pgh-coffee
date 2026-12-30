import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const SCAN_DIRS = ['app', 'lib', 'hooks', 'stores', 'scripts', 'netlify']
const SCAN_FILES = ['middleware.ts', 'instrumentation.ts', 'instrumentation-node.ts', 'next.config.js']
const PLATFORM_VARS = ['NODE_ENV', 'NEXT_PHASE', 'NEXT_RUNTIME', 'CONTEXT', 'ANALYZE']
const SOURCE_FILE = /\.(ts|tsx|js|mjs)$/

const getSourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return getSourceFiles(path)
    return SOURCE_FILE.test(name) ? [path] : []
  })

const getUsedEnvVars = () => {
  const files = [
    ...SCAN_DIRS.flatMap((dir) => getSourceFiles(join(ROOT, dir))),
    ...SCAN_FILES.map((file) => join(ROOT, file)),
  ]
  const used = new Set<string>()
  files.forEach((file) => {
    const matches = readFileSync(file, 'utf8').matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)
    Array.from(matches).forEach((m) => used.add(m[1]))
  })
  return Array.from(used)
}

const getDocumentedEnvVars = () => {
  const text = readFileSync(join(ROOT, '.env.example'), 'utf8')
  return text.split('\n').flatMap((line) => {
    const m = line.match(/^#?\s*([A-Z][A-Z0-9_]*)=/)
    return m ? [m[1]] : []
  })
}

describe('.env.example', () => {
  it('lists every env var the code reads', () => {
    const documented = getDocumentedEnvVars()
    const missing = getUsedEnvVars().filter(
      (name) => !PLATFORM_VARS.includes(name) && !documented.includes(name),
    )
    expect(missing).toEqual([])
  })
})
