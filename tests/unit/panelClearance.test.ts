import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const SCAN_DIRS = ['app', 'hooks']
const SOURCE_FILE = /\.tsx$/
const PANEL_VIEW_CALL = /setPanelContent\(\s*<([A-Z]\w*)/g
const CLEARANCE = /\b(?:lg:)?(?:mt|pt)-(?:1[2-9]|[2-9]\d)\b|(?:^|[\s"'`])-mt-\d+|PanelHeader|NewsHero|<img|bg-cover|[Hh]ero/

const getSourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return getSourceFiles(path)
    return SOURCE_FILE.test(name) ? [path] : []
  })

const files = SCAN_DIRS.flatMap((dir) => getSourceFiles(join(ROOT, dir)))

const getPanelViewNames = () => {
  const names = new Set<string>()
  files.forEach((file) => {
    const matches = readFileSync(file, 'utf8').matchAll(PANEL_VIEW_CALL)
    Array.from(matches).forEach((m) => names.add(m[1]))
  })
  return Array.from(names)
}

const findComponentFile = (name: string) =>
  files.find((file) => new RegExp(`(?:function|const)\\s+${name}\\b`).test(readFileSync(file, 'utf8')))

describe('panel views clear the floating SearchBar', () => {
  const names = getPanelViewNames()

  it('finds the panel views', () => {
    expect(names.length).toBeGreaterThan(5)
  })

  names.forEach((name) => {
    it(`${name} leads with a hero or top margin`, () => {
      const file = findComponentFile(name)
      expect(file, `source file for ${name}`).toBeTruthy()
      expect(readFileSync(file as string, 'utf8')).toMatch(CLEARANCE)
    })
  })
})
