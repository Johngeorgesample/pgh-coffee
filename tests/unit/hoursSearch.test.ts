// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import useShopsStore, { useDisplayedShops, useSearchNote } from '@/stores/coffeeShopsStore'
import type { TShop } from '@/types/shop-types'

const lark = {
  type: 'Feature',
  properties: { uuid: 'lark', name: 'Lark', neighborhood: 'Shadyside', address: '1 Main St, Pittsburgh, PA 15232' },
  geometry: { type: 'Point', coordinates: [0, 0] },
} as unknown as TShop
const larkHours = { lark: [{ day_of_week: 2, opens_at: '07:00:00', closes_at: '11:00:00', spans_midnight: false }] }

const useSearch = () => ({ count: useDisplayedShops().features.length, ...useSearchNote() })

describe('searching by hours', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-10T15:30:00Z'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    useShopsStore.setState({
      allShops: { type: 'FeatureCollection', features: [lark] },
      searchValue: '',
      shopHours: null,
      shopHoursFailed: false,
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each(['open now', 'open tommorow', 'work spot hours'])('loads hours for "%s"', async query => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => larkHours })
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(useSearch)
    expect(fetchMock).not.toHaveBeenCalled()

    act(() => useShopsStore.getState().setSearchValue(query))
    expect(result.current.isLoading).toBe(true)
    await act(async () => {})

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.current.isLoading).toBe(false)
  })

  it('drops a shop from "open now" once it closes', () => {
    useShopsStore.setState({ shopHours: larkHours, searchValue: 'open now' })
    const { result } = renderHook(useSearch)
    expect(result.current.count).toBe(1)

    act(() => vi.advanceTimersByTime(31 * 60_000))

    expect(result.current.count).toBe(0)
  })

  it('recovers when loading hours fails and is retried', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValueOnce({ ok: true, json: async () => larkHours })
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(useSearch)
    await act(async () => useShopsStore.getState().setSearchValue('open now'))
    expect(result.current).toMatchObject({ hasFailed: true, isLoading: false })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await act(() => useShopsStore.getState().fetchShopHours())

    expect(result.current).toMatchObject({ hasFailed: false, count: 1 })
  })
})
