import { describe, test, expect, vi, beforeEach, beforeAll } from 'vitest'

const mockEq = vi.fn()
const mockGte = vi.fn()
const mockOrder = vi.fn()
const mockLimit = vi.fn()
const mockResult = vi.fn()

vi.mock('@supabase/supabase-js', () => {
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    order: (...args: unknown[]) => {
      mockOrder(...args)
      return builder
    },
    limit: (...args: unknown[]) => {
      mockLimit(...args)
      return builder
    },
    eq: (...args: unknown[]) => {
      mockEq(...args)
      return builder
    },
    gte: (...args: unknown[]) => {
      mockGte(...args)
      return builder
    },
    then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(mockResult()).then(resolve, reject),
  }

  return {
    createClient: () => ({
      from: () => builder,
    }),
  }
})

describe('Events API Route - GET', () => {
  let GET: typeof import('@/app/api/events/route').GET

  beforeAll(async () => {
    const module = await import('@/app/api/events/route')
    GET = module.GET
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('returns all visible events when no filters are provided', async () => {
    const mockEvents = [{ id: 'event-1', title: 'Latte Art Class' }]
    mockResult.mockReturnValueOnce({ data: mockEvents, error: null })

    const request = new Request('http://localhost:3000/api/events')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual(mockEvents)
    // This endpoint's body varies by the shop_id/roaster_id query string, which
    // the CDN does not include in its cache key, so it must not be shared-cached.
    expect(response.headers.get('Cache-Control') ?? '').not.toContain('s-maxage=')
    expect(mockEq).toHaveBeenCalledWith('is_hidden', false)
    expect(mockEq).not.toHaveBeenCalledWith('shop_id', expect.anything())
    expect(mockEq).not.toHaveBeenCalledWith('roaster_id', expect.anything())
  })

  test('marks roasters verified via their owning company', async () => {
    const roaster = { name: 'Commonplace', is_verified: false, company: { is_verified: true } }
    mockResult.mockReturnValueOnce({ data: [{ id: 'event-1', roaster }], error: null })

    const [event] = await (await GET(new Request('http://localhost:3000/api/events'))).json()
    expect(event.roaster.is_verified).toBe(true)
  })

  test('filters by shop_id when provided', async () => {
    mockResult.mockReturnValueOnce({ data: [], error: null })

    const request = new Request('http://localhost:3000/api/events?shop_id=shop-123')
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(mockEq).toHaveBeenCalledWith('shop_id', 'shop-123')
  })

  test('filters by roaster_id when provided', async () => {
    mockResult.mockReturnValueOnce({ data: [], error: null })

    const request = new Request('http://localhost:3000/api/events?roaster_id=roaster-456')
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(mockEq).toHaveBeenCalledWith('roaster_id', 'roaster-456')
  })

  test('upcoming keeps events dated today in Pittsburgh after UTC has rolled over', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-24T02:00:00Z'), toFake: ['Date'] })
    mockResult.mockReturnValueOnce({ data: [], error: null })

    await GET(new Request('http://localhost:3000/api/events?upcoming=true'))
    vi.useRealTimers()

    expect(mockGte).toHaveBeenCalledWith('event_date', '2026-12-23')
  })

  test('limiting upcoming events selects the soonest ones', async () => {
    mockResult.mockReturnValueOnce({ data: [], error: null })

    await GET(new Request('http://localhost:3000/api/events?upcoming=true&limit=2'))

    expect(mockOrder).toHaveBeenCalledWith('event_date', { ascending: true })
    expect(mockLimit).toHaveBeenCalledWith(2)
  })

  test('the full list stays newest first and unlimited', async () => {
    mockResult.mockReturnValueOnce({ data: [], error: null })

    await GET(new Request('http://localhost:3000/api/events'))

    expect(mockOrder).toHaveBeenCalledWith('event_date', { ascending: false })
    expect(mockLimit).not.toHaveBeenCalled()
  })

  test('returns 500 on database error', async () => {
    mockResult.mockReturnValueOnce({ data: null, error: { message: 'Database error' } })

    const request = new Request('http://localhost:3000/api/events')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toBe('Error fetching events')
    // A database error must not be pinned in the shared CDN cache.
    expect(response.headers.get('Cache-Control') ?? '').not.toContain('s-maxage=')
  })
})
