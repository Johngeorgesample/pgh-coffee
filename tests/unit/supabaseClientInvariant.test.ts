import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const SCAN_DIRS = ['app', 'lib', 'hooks', 'stores', 'netlify']
const ALLOWED_FACTORY = join('lib', 'supabase', 'server-client.ts')
const DIRECT_SUPABASE_IMPORT = /import\s+(?!type\b)[^{};'"]*\{[^}]*\bcreateClient\b[^}]*\}\s*from\s+['"]@supabase\/supabase-js['"]/

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return sourceFiles(full)
    return /\.(ts|tsx)$/.test(entry) ? [full] : []
  })

describe('Supabase server client invariant', () => {
  it('only lib/supabase/server-client.ts imports @supabase/supabase-js directly', () => {
    const offenders = SCAN_DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)))
      .filter((file) => !file.endsWith(ALLOWED_FACTORY))
      .filter((file) => DIRECT_SUPABASE_IMPORT.test(readFileSync(file, 'utf8')))

    expect(
      offenders,
      'Use getClient() from @/lib/supabase/server-client (public reads) or createClient() ' +
        'from @/lib/supabase/server or @/lib/supabase/client (session-aware) instead of importing ' +
        '@supabase/supabase-js directly:\n' +
        offenders.map((f) => `  - ${f.replace(ROOT + '/', '')}`).join('\n'),
    ).toEqual([])
  })
})
