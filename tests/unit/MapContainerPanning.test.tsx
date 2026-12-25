import { describe, it, expect, vi, beforeEach } from 'vitest'
import { forwardRef, useImperativeHandle } from 'react'
import { render } from '@testing-library/react'
import MapContainer from '@/app/components/MapContainer'
import useShopsStore, { useDisplayedShops } from '@/stores/coffeeShopsStore'
import { useShopSelection, useShopsInView } from '@/hooks'

const flyTo = vi.fn()
let mapReady = true
let mapProps: any

vi.mock('react-map-gl', () => ({
  default: forwardRef((props: any, ref: any) => {
    mapProps = props
    useImperativeHandle(ref, () => (mapReady ? { flyTo, getZoom: () => 12, getMap: () => null } : null))
    return <div>{props.children}</div>
  }),
  Source: ({ children }: any) => <div>{children}</div>,
  Layer: () => null,
}))

vi.mock('@/stores/coffeeShopsStore', () => ({
  default: vi.fn(),
  useDisplayedShops: vi.fn(),
  useIsClosed: () => () => false, useNearestShops: () => [],
}))

vi.mock('@/app/components/MapChips', () => ({ default: () => null }))

vi.mock('@/hooks', () => ({
  useShopSelection: vi.fn(),
  useShopsInView: vi.fn(),
  useAnalytics: () => vi.fn(),
}))

describe('MapContainer panning', () => {
  beforeEach(() => {
    flyTo.mockClear()
    mapReady = true
    vi.mocked(useDisplayedShops).mockReturnValue({ type: 'FeatureCollection', features: [] } as any)
    vi.mocked(useShopsStore).mockReturnValue(undefined as any)
    vi.mocked(useShopSelection).mockReturnValue({ handleShopSelect: vi.fn() } as any)
    vi.mocked(useShopsInView).mockReturnValue({ shopsInView: [], updateBounds: vi.fn() } as any)
  })

  it('pans to the selected shop', () => {
    render(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.99, 40.44]} />)

    expect(flyTo).toHaveBeenCalledTimes(1)
    expect(flyTo).toHaveBeenCalledWith(expect.objectContaining({ center: [-79.99, 40.44] }))
  })

  it('does not pan again when a re-render passes an equal coordinate array', () => {
    const { rerender } = render(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.99, 40.44]} />)
    flyTo.mockClear()

    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.99, 40.44]} />)

    expect(flyTo).not.toHaveBeenCalled()
  })

  it('pans when the selected shop actually changes', () => {
    const { rerender } = render(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.99, 40.44]} />)
    flyTo.mockClear()

    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.92, 40.46]} />)

    expect(flyTo).toHaveBeenCalledWith(expect.objectContaining({ center: [-79.92, 40.46] }))
  })

  it('pans once the map loads when it was not ready on mount', () => {
    mapReady = false
    const { rerender } = render(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.99, 40.44]} />)
    expect(flyTo).not.toHaveBeenCalled()

    mapReady = true
    rerender(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[-79.99, 40.44]} />)
    mapProps.onLoad({ target: { getBounds: () => null } })

    expect(flyTo).toHaveBeenCalledWith(expect.objectContaining({ center: [-79.99, 40.44] }))
  })
})
