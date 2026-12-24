// @vitest-environment node
import { describe, test, expect, vi, beforeEach, beforeAll } from 'vitest'
import { NextRequest } from 'next/server'

const mockLimit = vi.fn()
const mockEq = vi.fn()

// getEventByIdPrefix prefix-matches the uuid `id` column via a bounded range
// (.gte(...).lte(...)) rather than LIKE, because `uuid` is a Postgres uuid type
// with no LIKE operator. The chain resolves at .limit().
vi.mock('@supabase/supabase-js', () => {
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    eq: (...args: unknown[]) => {
      mockEq(...args)
      return builder
    },
    gte: vi.fn(() => builder),
    lte: vi.fn(() => builder),
    limit: () => mockLimit(),
  }

  return { createClient: () => ({ from: () => builder }) }
})

describe('Event by-slug API Route', () => {
  let GET: typeof import('@/app/api/events/by-slug/[slug]/route').GET

  beforeAll(async () => {
    GET = (await import('@/app/api/events/by-slug/[slug]/route')).GET
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const event = { id: '12345678-aaaa-bbbb-cccc-111111111111', title: 'Latte Throwdown' }

  const callWith = (slug: string) =>
    GET(new NextRequest(`http://localhost:3000/api/events/by-slug/${slug}`), { params: Promise.resolve({ slug }) })

  test('resolves an event matching the id prefix in the slug', async () => {
    mockLimit.mockResolvedValueOnce({ data: [event], error: null })

    const response = await callWith('latte-throwdown-12345678')
    expect(response.status).toBe(200)
    expect((await response.json()).title).toBe('Latte Throwdown')
  })

  test('marks the shop and roaster verified when their owning company is verified', async () => {
    const company = { is_verified: true }
    const shop = { name: 'De Fer', is_verified: false, company }
    const roaster = { name: 'Commonplace', is_verified: false, company }
    mockLimit.mockResolvedValueOnce({ data: [{ ...event, shop, roaster }], error: null })

    const body = await (await callWith('latte-throwdown-12345678')).json()
    expect(body.shop.is_verified).toBe(true)
    expect(body.roaster.is_verified).toBe(true)
  })

  test('returns 404 without querying when the slug has no id suffix', async () => {
    const response = await callWith('not-a-real-slug')
    expect(response.status).toBe(404)
    expect(mockLimit).not.toHaveBeenCalled()
  })

  test('returns 404 when no event matches the prefix', async () => {
    mockLimit.mockResolvedValueOnce({ data: [], error: null })

    const response = await callWith('ghost-event-deadbeef')
    expect(response.status).toBe(404)
  })

  test('returns 500, not 404, on database error', async () => {
    mockLimit.mockResolvedValueOnce({ data: null, error: { message: 'Database error' } })

    const response = await callWith('whatever-12345678')
    expect(response.status).toBe(500)
  })

  test('excludes hidden events', async () => {
    mockLimit.mockResolvedValueOnce({ data: [], error: null })

    await callWith('latte-throwdown-12345678')

    expect(mockEq).toHaveBeenCalledWith('is_hidden', false)
  })
})
