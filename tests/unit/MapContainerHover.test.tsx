import { beforeEach, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import MapContainer from '@/app/components/MapContainer'
import useShopsStore, { useDisplayedShops } from '@/stores/coffeeShopsStore'

let mapProps: any
let shopSource: any
let popupInfo: any

vi.mock('react-map-gl', () => ({
  default: (props: any) => {
    mapProps = props
    return <div>{props.children}</div>
  },
  Source: ({ id, data }: any) => {
    if (id === 'my-data') shopSource = data
    return null
  },
  Layer: () => null,
}))
vi.mock('@/stores/coffeeShopsStore', () => ({
  default: vi.fn(),
  useDisplayedShops: vi.fn(),
  useIsClosed: () => () => false,
}))
vi.mock('@/app/components/MapChips', () => ({ default: () => null }))
vi.mock('@/app/components/map/MapPopups', () => ({
  default: (props: any) => {
    popupInfo = props.popupInfo
    return null
  },
}))
vi.mock('@/app/components/map/useMapViewportSync', () => ({ useMapViewportSync: () => ({ syncOnLoad: vi.fn() }) }))
vi.mock('@/hooks', () => ({
  useShopSelection: () => ({ handleShopSelect: vi.fn() }),
  useShopsInView: () => ({ shopsInView: [], updateBounds: vi.fn() }),
}))

const shop = {
  type: 'Feature',
  properties: { uuid: 'a', name: 'Redhawk', neighborhood: 'Oakland', photo: 'a.jpg', selected: true, description: 'long' },
  geometry: { type: 'Point', coordinates: [-79.95, 40.46] },
}

beforeEach(() => {
  const state = { hoveredShop: shop, currentShop: {}, passportMode: false }
  vi.mocked(useShopsStore).mockImplementation(((selector: (s: any) => unknown) => selector(state)) as any)
  vi.mocked(useDisplayedShops).mockReturnValue({ type: 'FeatureCollection', features: [shop] } as any)
  render(<MapContainer onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)
})

it('shows full shop details for the feature under the pointer and clears them off it', () => {
  act(() => mapProps.onMouseMove({ features: [{ properties: { uuid: 'a' } }] }))
  expect(popupInfo).toMatchObject({ uuid: 'a', name: 'Redhawk', photo: 'a.jpg' })

  act(() => mapProps.onMouseMove({ features: [] }))
  expect(popupInfo).toBeNull()
})

it('sends the map only what its layers and click lookup read', () => {
  expect(shopSource.features[0].properties).toEqual({
    uuid: 'a',
    selected: true,
    hovered: true,
    visited: false,
    muted: false,
  })
})
