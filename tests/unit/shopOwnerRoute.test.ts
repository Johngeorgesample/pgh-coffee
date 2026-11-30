import { describe, test, expect, vi, beforeEach } from 'vitest'
import { PATCH } from '@/app/api/shops/[uuid]/owner/route'

const mockGetUser = vi.fn()
const mockRpc = vi.fn()
const mockUpdate = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      auth: { getUser: mockGetUser },
      rpc: mockRpc,
      from: () => ({
        update: (patch: unknown) => {
          mockUpdate(patch)
          return { eq: () => ({ select: () => ({ single: () => Promise.resolve({ data: { uuid: 'shop-1', name: 'Shop' }, error: null }) }) }) }
        },
      }),
    }),
  ),
}))

vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), error: vi.fn() } }))

const patch = (body: unknown) =>
  PATCH(new Request('http://localhost/api/shops/shop-1/owner', { method: 'PATCH', body: JSON.stringify(body) }), {
    params: Promise.resolve({ uuid: 'shop-1' }),
  })

describe('PATCH /api/shops/[uuid]/owner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
  })

  test('rejects a signed-in non-owner with 403 and writes nothing', async () => {
    mockRpc.mockResolvedValue({ data: false, error: null })
    const res = await patch({ website: 'https://example.com' })
    expect(res.status).toBe(403)
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  test('rejects a conflicting amenity pair before touching the database', async () => {
    const res = await patch({ amenities: ['free_wifi', 'no_wifi'] })
    expect(res.status).toBe(400)
    expect(mockRpc).not.toHaveBeenCalled()
  })

  test('rejects a JSON body that is not an object with 400', async () => {
    const res = await patch('hello')
    expect(res.status).toBe(400)
  })

  test('saves a trimmed note', async () => {
    mockRpc.mockResolvedValue({ data: true, error: null })
    const res = await patch({ owner_note: '  New roast on Fridays  ' })
    expect(res.status).toBe(200)
    expect(mockUpdate).toHaveBeenCalledWith({ owner_note: 'New roast on Fridays' })
  })
})
