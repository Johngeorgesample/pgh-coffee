import { beforeEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import MapContainer from '@/app/components/MapContainer'

let mapProps: any
const onBrowseShops = vi.fn()

vi.mock('react-map-gl', () => ({
  default: (props: any) => {
    mapProps = props
    return null
  },
  Source: () => null,
  Layer: () => null,
}))
vi.mock('@/app/components/MapChips', () => ({ default: () => null }))
vi.mock('@/app/components/map/useMapViewportSync', () => ({ useMapViewportSync: () => ({ syncOnLoad: vi.fn() }) }))
vi.mock('@/hooks', () => ({
  useShopSelection: () => ({ handleShopSelect: vi.fn() }),
  useShopsInView: () => ({ shopsInView: [], updateBounds: vi.fn() }),
}))

const fail = () => act(() => mapProps.onError({ error: new Error('no WebGL') }))
const load = () => act(() => mapProps.onLoad({}))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<MapContainer onBrowseShops={onBrowseShops} currentShopCoordinates={[0, 0]} />)
})

it('offers the shop list when the map cannot start', () => {
  fail()
  fireEvent.click(screen.getByRole('button', { name: 'Browse the shop list' }))
  expect(onBrowseShops).toHaveBeenCalled()
})

it('takes the notice back if the map loads after all', () => {
  fail()
  load()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('ignores a stray tile error once the map is up', () => {
  load()
  fail()
  expect(screen.queryByRole('alert')).toBeNull()
})
