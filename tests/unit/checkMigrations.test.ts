import { describe, test, expect } from 'vitest'
import {
  findDuplicateTimestamps,
  findForbiddenTransactionStatements,
  validateMigrationDiff,
  validateMigrationFilename,
  validateTimestampOrder,
} from '@/scripts/lib/migrations.mjs'

describe('Supabase migration guards', () => {
  test('accepts standard 14-digit timestamped migration filenames and rejects rollbacks or loose names', () => {
    expect(validateMigrationFilename('20261130120000_descriptions_voice_refresh.sql')).toEqual({
      ok: true,
      timestamp: '20261130120000',
    })

    expect(validateMigrationFilename('20261130120000_foo-rollback.sql').ok).toBe(false)
    expect(validateMigrationFilename('descriptions-voice-refresh.sql').ok).toBe(false)
    expect(validateMigrationFilename('20261130_short_ts.sql').ok).toBe(false)
    expect(validateMigrationFilename('README.md')).toEqual({ ok: true, timestamp: null })
  })

  test('flags top-level BEGIN/COMMIT/ROLLBACK while allowing comments, dollar-quoted strings, and PL/pgSQL bodies', () => {
    expect(findForbiddenTransactionStatements('BEGIN;\nUPDATE shops SET description = $d$hi$d$;\nCOMMIT;')).toEqual([
      'BEGIN',
      'COMMIT',
    ])

    const plpgsql = [
      '-- BEGIN; COMMIT; inside a comment is fine',
      "UPDATE shops SET description = $d$BEGIN; don't trip on dollar-quoted prose; COMMIT;$d$;",
      'CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger AS $$',
      'BEGIN',
      '  INSERT INTO public.profiles (id) VALUES (NEW.id);',
      '  RETURN NEW;',
      'END;',
      '$$ LANGUAGE plpgsql;',
    ].join('\n')

    expect(findForbiddenTransactionStatements(plpgsql)).toEqual([])

    expect(
      findForbiddenTransactionStatements('BEGIN ISOLATION LEVEL SERIALIZABLE;\nSELECT 1;\nCOMMIT AND NO CHAIN;\nCOMMIT'),
    ).toEqual(['BEGIN', 'COMMIT', 'COMMIT'])

    expect(findForbiddenTransactionStatements("SELECT E'can\\'t'; COMMIT;")).toEqual(['COMMIT'])
    expect(findForbiddenTransactionStatements("SELECT 'C:\\'; SELECT 1;")).toEqual([])
    expect(findForbiddenTransactionStatements('SELECT 1;\nEND;\nABORT;')).toEqual(['END', 'ABORT'])
    expect(findForbiddenTransactionStatements('CREATE TABLE "don\'t" (id int); COMMIT;')).toEqual(['COMMIT'])
    expect(findForbiddenTransactionStatements('CREATE TABLE "x; BEGIN" (id int);')).toEqual([])
    expect(findForbiddenTransactionStatements('CREATE TABLE "a""; BEGIN" (id int);')).toEqual([])
  })

  test('rejects editing, renaming, or deleting already-merged migrations while allowing additions', () => {
    const okDiff = validateMigrationDiff([
      'A\tsupabase/migrations/20261130120000_add_index.sql',
      'M\tsupabase/migrations/README.md',
    ])
    expect(okDiff.ok).toBe(true)
    expect(okDiff.added).toEqual(['20261130120000_add_index.sql'])

    const badDiff = validateMigrationDiff([
      'M\tsupabase/migrations/20261130120000_add_index.sql',
      'D\tsupabase/migrations/20261129120000_old.sql',
      'R100\tsupabase/migrations/20261128120000_older.sql\tsupabase/migrations/20261128120000_older.txt',
    ])
    expect(badDiff.ok).toBe(false)
    expect(badDiff.errors).toHaveLength(3)
  })

  test('enforces strictly newer timestamps than the newest merged migration on base', () => {
    const existing = [
      '20261129100000_first.sql',
      '20261130080000_second.sql',
    ]

    expect(validateTimestampOrder(existing, ['20261130090000_third.sql']).ok).toBe(true)
    expect(validateTimestampOrder(existing, ['20261130070000_out_of_order.sql']).ok).toBe(false)
    expect(validateTimestampOrder(existing, ['20261130080000_same_ts.sql']).ok).toBe(false)
  })

  test('rejects two migrations sharing a timestamp', () => {
    expect(findDuplicateTimestamps(['20261130120000_a.sql', '20261130120001_b.sql'])).toEqual([])
    expect(findDuplicateTimestamps(['20261130120000_a.sql', '20261130120000_b.sql'])).toHaveLength(1)
  })
})
