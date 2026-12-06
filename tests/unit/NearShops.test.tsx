import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import NearShops from '@/app/components/NearShops'
import useShopsStore from '@/stores/coffeeShopsStore'
import { TShop } from '@/types/shop-types'

vi.mock('@/app/components/AmenityFilterList', () => ({ AmenityFilterList: () => null }))
vi.mock('@/app/components/ShopList', () => ({
  default: ({ coffeeShops }: { coffeeShops: TShop[] }) => (
    <ul>
      {coffeeShops.map(shop => (
        <li key={shop.properties.uuid}>{shop.properties.name}</li>
      ))}
    </ul>
  ),
}))

const point: [number, number] = [-79.95, 40.46]
const inkwell = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-79.951, 40.461] },
  properties: { uuid: 'inkwell', name: 'Inkwell', address: '1', neighborhood: 'Lawrenceville', amenities: ['free_wifi'] },
} as unknown as TShop

const renderNear = () => render(<NearShops query="15201" label="15201" point={point} />)

describe('NearShops', () => {
  beforeEach(() => {
    useShopsStore.setState({
      allShops: { type: 'FeatureCollection', features: [inkwell] },
      nearPoint: point,
      activeAmenityFilters: [],
      openNow: false,
    })
  })

  it('stays quiet while shops are still loading', () => {
    useShopsStore.setState({ allShops: { type: 'FeatureCollection', features: [] } })
    renderNear()
    expect(screen.queryByText('No shops match these filters')).toBeNull()
  })

  it('explains an empty result and clears every filter on request', () => {
    useShopsStore.setState({ activeAmenityFilters: ['dogs_inside'], openNow: true })
    renderNear()
    expect(screen.queryByText('Inkwell')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getByText('Inkwell')).toBeInTheDocument()
    expect(useShopsStore.getState()).toMatchObject({ activeAmenityFilters: [], openNow: false })
  })
})
