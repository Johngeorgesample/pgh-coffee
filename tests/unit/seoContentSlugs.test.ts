import { describe, test, expect, vi } from 'vitest'

const rows = [
  { id: 'aaaa1111-0000-0000-0000-000000000000', title: 'Latte Art Throwdown', is_hidden: false },
  { id: 'bbbb2222-0000-0000-0000-000000000000', title: 'Secret Cupping', is_hidden: true },
]

vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({}) }))
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }))
vi.mock('@/lib/supabase/server-client', () => ({
  getClient: () => ({
    from: () => ({
      select: () => ({
        eq: async (column: 'is_hidden', value: boolean) => ({ data: rows.filter(r => r[column] === value), error: null }),
      }),
    }),
  }),
}))

import { getContentSlugsForSeo } from '@/app/utils/seo'

describe('getContentSlugsForSeo', () => {
  test('lists only visible events, as the slugs their pages resolve', async () => {
    expect(await getContentSlugsForSeo('events')).toEqual(['latte-art-throwdown-aaaa1111'])
  })
})
