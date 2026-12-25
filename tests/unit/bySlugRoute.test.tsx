// @vitest-environment node
import { describe, test, expect, vi, beforeEach, beforeAll } from 'vitest'
import { NextRequest } from 'next/server'

const mockLimit = vi.fn()

// Mock Supabase client. getShopByUuidPrefix prefix-matches the uuid column via
// a bounded range (.gte(...).lte(...)) rather than LIKE, because `uuid` is a
// Postgres uuid type with no LIKE operator. The chain resolves at .limit().
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        gte: () => ({
          lte: () => ({
            limit: mockLimit,
          }),
        }),
      }),
    }),
  }),
}))

describe('Shop by-slug API Route', () => {
  let GET: typeof import('@/app/api/shops/by-slug/[slug]/route').GET

  beforeAll(async () => {
    const module = await import('@/app/api/shops/by-slug/[slug]/route')
    GET = module.GET
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const matchingShop = {
    name: 'Trace Echo + Ghost Coffee',
    neighborhood: 'Lawrenceville',
    address: '123 Main St',
    photo: 'photo.jpg',
    website: 'https://example.com',
    uuid: '12345678-aaaa-bbbb-cccc-111111111111',
    latitude: 40.4363,
    longitude: -79.925,
    company: null,
  }

  test('resolves a shop matching the uuid prefix in the slug', async () => {
    mockLimit.mockResolvedValueOnce({ data: [matchingShop], error: null })

    const slug = 'trace-echo-ghost-coffee-lawrenceville-12345678'
    const request = new NextRequest(`http://localhost:3000/api/shops/by-slug/${slug}`)
    const params = Promise.resolve({ slug })

    const response = await GET(request, { params })
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.properties.name).toBe('Trace Echo + Ghost Coffee')
    expect(data.properties.neighborhood).toBe('Lawrenceville')
    expect(response.headers.get('Cache-Control')).toContain('s-maxage')
  })

  test('returns 404 without querying the database when the slug has no uuid suffix', async () => {
    const slug = 'not-a-real-slug'
    const request = new NextRequest(`http://localhost:3000/api/shops/by-slug/${slug}`)
    const params = Promise.resolve({ slug })

    const response = await GET(request, { params })
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.message).toBe('Shop not found')
    expect(mockLimit).not.toHaveBeenCalled()
  })

  test('returns 404 when no shop matches the uuid prefix', async () => {
    mockLimit.mockResolvedValueOnce({ data: [], error: null })

    const slug = 'some-slug-deadbeef'
    const request = new NextRequest(`http://localhost:3000/api/shops/by-slug/${slug}`)
    const params = Promise.resolve({ slug })

    const response = await GET(request, { params })
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.message).toBe('Shop not found')
  })

  test('returns 500 (not 404) on database error so an outage is not masked as not-found', async () => {
    mockLimit.mockResolvedValueOnce({ data: null, error: { message: 'Database error' } })

    const slug = 'some-slug-12345678'
    const request = new NextRequest(`http://localhost:3000/api/shops/by-slug/${slug}`)
    const params = Promise.resolve({ slug })

    const response = await GET(request, { params })
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.message).toBe('Error fetching shop')
    expect(response.headers.get('Cache-Control') ?? '').not.toContain('s-maxage')
  })
})
