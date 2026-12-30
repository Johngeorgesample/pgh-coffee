import { mkdtempSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { checkNodeModulesNotSymlink, checkNodeVersion, runPreflight } from '@/scripts/preflight.mjs'

const tempDirs: string[] = []

const makeTempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'pgh-preflight-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop() as string, { recursive: true, force: true })
  }
})

describe('preflight checks', () => {
  it('rejects Node versions below .nvmrc', () => {
    expect(checkNodeVersion('v18.20.0', 22)).toMatch(/node 22\+ required/)
  })

  it('allows Node versions at or above .nvmrc', () => {
    expect(checkNodeVersion('v22.0.0', 22)).toBeNull()
  })

  it('rejects a symlinked node_modules in dev mode with copy/install guidance', () => {
    const target = makeTempDir()
    const worktree = makeTempDir()
    symlinkSync(target, join(worktree, 'node_modules'))

    const error = runPreflight('dev', worktree, 'v22.0.0')
    expect(error).toMatch(/symlink/i)
    expect(error).toContain('cp -Rc')
    expect(error).toContain('npm ci')
  })

  it('allows a real node_modules directory in dev mode', () => {
    const worktree = makeTempDir()
    mkdirSync(join(worktree, 'node_modules'))

    expect(checkNodeModulesNotSymlink(worktree)).toBeNull()
    expect(runPreflight('dev', worktree, 'v22.0.0')).toBeNull()
  })

  it('does not fail when node_modules does not exist yet', () => {
    const worktree = makeTempDir()

    expect(checkNodeModulesNotSymlink(worktree)).toBeNull()
  })
})
