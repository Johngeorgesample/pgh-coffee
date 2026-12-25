import { describe, it, expect, vi, beforeEach } from 'vitest'
import { forwardRef, useImperativeHandle } from 'react'
import { render } from '@testing-library/react'
import MapContainer from '@/app/components/MapContainer'
import useShopsStore, { useDisplayedShops, useNearestShops } from '@/stores/coffeeShopsStore'
import { useShopSelection, useShopsInView } from '@/hooks'

const fitBounds = vi.fn()

vi.mock('react-map-gl', () => ({
  default: forwardRef((props: any, ref: any) => {
    useImperativeHandle(ref, () => ({ flyTo: vi.fn(), fitBounds, getZoom: () => 12, getMap: () => null }))
    return <div>{props.children}</div>
  }),
  Source: ({ children }: any) => <div>{children}</div>,
  Layer: () => null,
}))
vi.mock('@/stores/coffeeShopsStore', () => ({
  default: vi.fn(),
  useDisplayedShops: vi.fn(),
  useIsClosed: () => () => false,
  useNearestShops: vi.fn(),
}))
vi.mock('@/app/components/MapChips', () => ({ default: () => null }))
vi.mock('@/hooks', () => ({ useShopSelection: vi.fn(), useShopsInView: vi.fn(), useAnalytics: () => vi.fn() }))

const nearPoint: [number, number] = [-79.95, 40.46]
let storeState: Record<string, unknown>

const near = (...shops: [string, number, number][]) =>
  shops.map(([uuid, lng, lat]) => ({ shop: { geometry: { coordinates: [lng, lat] }, properties: { uuid } }, meters: 0 }))

const renderMap = () => render(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)

describe('MapContainer near fit', () => {
  beforeEach(() => {
    fitBounds.mockClear()
    window.history.replaceState(null, '', '/?near=me')
    storeState = { nearPoint, currentShop: {} }
    vi.mocked(useShopsStore).mockImplementation(((selector: (s: any) => unknown) => selector(storeState)) as any)
    vi.mocked(useDisplayedShops).mockReturnValue({ type: 'FeatureCollection', features: [] } as any)
    vi.mocked(useShopSelection).mockReturnValue({ handleShopSelect: vi.fn() } as any)
    vi.mocked(useShopsInView).mockReturnValue({ shopsInView: [], updateBounds: vi.fn() } as any)
    vi.mocked(useNearestShops).mockImplementation(() => near(['a', -79.96, 40.45], ['b', -79.9, 40.47]) as any)
  })

  it('fits the near point and its shops together', () => {
    renderMap()
    expect(fitBounds).toHaveBeenCalledTimes(1)
    expect(fitBounds.mock.calls[0][0]).toEqual([-79.96, 40.45, -79.9, 40.47])
  })

  it('does not refit when the same shops come back as a new list', () => {
    const { rerender } = renderMap()
    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)
    expect(fitBounds).toHaveBeenCalledTimes(1)
  })

  it('refits when the near shops change', () => {
    const { rerender } = renderMap()
    vi.mocked(useNearestShops).mockImplementation(() => near(['b', -79.9, 40.47]) as any)
    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)
    expect(fitBounds).toHaveBeenCalledTimes(2)
  })

  it('leaves the map to the selected shop, then fits again once it is deselected', () => {
    storeState = { nearPoint, currentShop: { properties: { uuid: 'a' } } }
    const { rerender } = renderMap()
    vi.mocked(useNearestShops).mockImplementation(() => near(['c', -79.8, 40.5]) as any)
    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)
    expect(fitBounds).not.toHaveBeenCalled()

    storeState = { nearPoint, currentShop: {} }
    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)
    expect(fitBounds).toHaveBeenCalledTimes(1)
  })
})
