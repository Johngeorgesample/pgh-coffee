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

  test('flags top-level transaction control while allowing comments, quoted text, and PL/pgSQL bodies', async () => {
    const plpgsql = [
      '-- BEGIN; COMMIT; inside a comment is fine',
      "UPDATE shops SET description = $d$BEGIN; don't trip on dollar-quoted prose; COMMIT;$d$;",
      "SELECT E'can\\'t; COMMIT;', 'C:\\';",
      'CREATE TABLE "x; BEGIN" (id int);',
      'CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger AS $$',
      'BEGIN',
      '  INSERT INTO public.profiles (id) VALUES (NEW.id);',
      '  RETURN NEW;',
      'END;',
      '$$ LANGUAGE plpgsql;',
      'SAVEPOINT s; RELEASE SAVEPOINT s;',
    ].join('\n')
    expect(await findForbiddenTransactionStatements(plpgsql)).toEqual([])

    const explicit = [
      'BEGIN ISOLATION LEVEL SERIALIZABLE;',
      'START TRANSACTION;',
      'CREATE TABLE "don\'t" (id int);',
      'CREATE TABLE foo$tag$ (id int);',
      'COMMIT AND NO CHAIN;',
      'END;',
      'ABORT;',
      'ROLLBACK',
    ].join('\n')
    expect(await findForbiddenTransactionStatements(explicit)).toEqual([
      'BEGIN',
      'START',
      'COMMIT',
      'COMMIT',
      'ROLLBACK',
      'ROLLBACK',
    ])
  })

  test('rejects SQL that does not parse', async () => {
    await expect(findForbiddenTransactionStatements('SELEC 1;')).rejects.toThrow(/syntax error/)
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
