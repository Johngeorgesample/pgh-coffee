import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import useCoffeeShopsStore from '@/stores/coffeeShopsStore'
import { isOptimizableImageUrl } from '@/app/utils/imageUrl'

describe('coffeeShopsStore.fetchCoffeeShops', () => {
  beforeEach(() => {
    useCoffeeShopsStore.setState({
      allShops: { type: 'FeatureCollection', features: [] },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('deduplicates concurrent in-flight /api/shops/geojson requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ type: 'FeatureCollection', features: [] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await Promise.all([
      useCoffeeShopsStore.getState().fetchCoffeeShops(),
      useCoffeeShopsStore.getState().fetchCoffeeShops(),
    ])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/shops/geojson')
  })

  it('clears the failure once a retry succeeds', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 500 })
        .mockResolvedValue({ ok: true, json: async () => ({ type: 'FeatureCollection', features: [{}] }) }),
    )

    await useCoffeeShopsStore.getState().fetchCoffeeShops()
    expect(useCoffeeShopsStore.getState().shopsFailed).toBe(true)

    await useCoffeeShopsStore.getState().fetchCoffeeShops()
    expect(useCoffeeShopsStore.getState()).toMatchObject({ shopsFailed: false, allShops: { features: [{}] } })
  })
})

describe('isOptimizableImageUrl', () => {
  it('accepts root-relative paths and Supabase public storage URLs', () => {
    expect(isOptimizableImageUrl('/logo.png')).toBe(true)
    expect(
      isOptimizableImageUrl(
        'https://uljutxoijtvtcxvatqso.supabase.co/storage/v1/object/public/shop-photos/bellevue/haven_cafe.jpg',
      ),
    ).toBe(true)
  })

  it('rejects relative fixtures and non-Supabase hosts', () => {
    expect(isOptimizableImageUrl('test-photo-url.jpg')).toBe(false)
    expect(isOptimizableImageUrl('https://example.com/photo.jpg')).toBe(false)
  })
})
