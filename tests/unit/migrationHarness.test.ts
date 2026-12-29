import { describe, it, expect } from 'vitest'
import { execFileSync } from 'child_process'
import { accessSync, constants, readFileSync } from 'fs'
import path from 'path'

const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts')
const TEST_MIGRATION_SH = path.join(SCRIPTS_DIR, 'test-migration.sh')

describe('local migration test harness', () => {
  it('scripts/test-migration.sh is executable, valid bash, and uses a short /tmp socket dir', () => {
    accessSync(TEST_MIGRATION_SH, constants.X_OK)
    execFileSync('bash', ['-n', TEST_MIGRATION_SH], { stdio: 'pipe' })

    const script = readFileSync(TEST_MIGRATION_SH, 'utf8')
    expect(script).toMatch(/mktemp -d \/tmp\//)
    expect(script).toContain('-k $PG_TMPDIR')
  })
})
