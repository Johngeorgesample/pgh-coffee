import { describe, it, expect } from 'vitest'
import { execFileSync } from 'child_process'
import { accessSync, constants, readFileSync } from 'fs'
import path from 'path'

const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts')
const TEST_DB_SQL = path.join(SCRIPTS_DIR, 'test-db.sql')
const TEST_MIGRATION_SH = path.join(SCRIPTS_DIR, 'test-migration.sh')

describe('local migration test harness', () => {
  it('scripts/test-db.sql defines Supabase auth stubs, roles, and core tables', () => {
    const sql = readFileSync(TEST_DB_SQL, 'utf8')

    for (const role of ['anon', 'authenticated', 'service_role']) {
      expect(sql).toContain(`CREATE ROLE ${role}`)
    }
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS auth.users')
    expect(sql).toContain('CREATE OR REPLACE FUNCTION auth.uid()')

    for (const table of [
      'companies',
      'roaster',
      'shops',
      'events',
      'updates',
      'shop_reports',
      'claims',
      'shop_hours',
      'shop_hours_meta',
      'user_visits',
      'profiles',
      'user_tasting_notes',
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`)
    }
    expect(sql).toContain('ALTER DEFAULT PRIVILEGES IN SCHEMA public')
  })

  it('scripts/test-migration.sh is executable, valid bash, and uses a short /tmp socket dir', () => {
    accessSync(TEST_MIGRATION_SH, constants.X_OK)
    execFileSync('bash', ['-n', TEST_MIGRATION_SH], { stdio: 'pipe' })

    const script = readFileSync(TEST_MIGRATION_SH, 'utf8')
    expect(script).toMatch(/mktemp -d \/tmp\//)
    expect(script).toContain('-k $PG_TMPDIR')
  })
})
