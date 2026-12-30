import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { currentPosition } from '@/app/utils/geocode'
import ShopSearch from '@/app/components/ShopSearch'

const noEntities = { roasters: [], companies: [] }
const loadedShops = { features: [{}] }
let mockState: Record<string, unknown> & { features: unknown[]; entities: Record<string, unknown[]>; closed: string[] } = { searchValue: '', features: [] as unknown[], entities: noEntities as Record<string, unknown[]>, closed: [] as string[] }
vi.mock('@/stores/coffeeShopsStore', () => ({
  __esModule: true,
  default: (selector: (s: unknown) => unknown) => selector({ allShops: loadedShops, ...mockState }),
  useSearchNote: () => mockState.searchNote ?? { note: null, isLoading: false, hasFailed: false },
  useIsNaturalSearch: () => mockState.isNatural ?? false,
  useDisplayedShops: () => ({ features: mockState.features }),
  useIsClosed: () => (uuid: string) => mockState.closed.includes(uuid),
}))
vi.mock('@/app/components/ShopList', () => ({
  default: ({ coffeeShops, isClosed }: { coffeeShops: { properties: { uuid: string } }[]; isClosed: (uuid: string) => boolean }) => (
    <ul>
      {coffeeShops.map(({ properties: { uuid } }) => (
        <li key={uuid}>{isClosed(uuid) ? `${uuid} (closed)` : uuid}</li>
      ))}
    </ul>
  ),
}))
vi.mock('@/app/components/EntitySearchResults', () => ({ default: () => null }))
vi.mock('@/hooks/useMatchedEntities', () => ({ useMatchedEntities: () => mockState.entities }))
vi.mock('@/hooks/useAnalytics', () => ({ useAnalytics: () => vi.fn() }))
vi.mock('@/app/utils/geocode', () => ({ currentPosition: vi.fn(() => new Promise(() => {})), geocode: vi.fn() }))
vi.mock('next/dynamic', () => ({ default: () => () => null }))

describe('ShopSearch', () => {
  it('explains an empty result for a search', () => {
    mockState = { searchValue: 'zzz', features: [], entities: noEntities, closed: [] }
    render(<ShopSearch />)
    expect(screen.getByText(/Nothing matches/)).toHaveTextContent('zzz')
  })

  it('does not report an empty result while shops are still loading', () => {
    mockState = { searchValue: 'zzz', features: [], entities: noEntities, closed: [], allShops: { features: [] } }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('suppresses the empty-result notice for address and ZIP searches', () => {
    mockState = { searchValue: '5230 Centre Ave', features: [], entities: noEntities, closed: [] }
    const { rerender } = render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
    expect(screen.getByText(/Shops near/)).toHaveTextContent('5230 Centre Ave')

    mockState = { searchValue: '15299', features: [], entities: noEntities, closed: [] }
    rerender(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('offers a retry instead of an empty result when hours could not be loaded', () => {
    const fetchShopHours = vi.fn()
    const searchNote = { note: 'Opening hours couldn’t be loaded', isLoading: false, hasFailed: true }
    mockState = { searchValue: 'open late', features: [], entities: noEntities, closed: [], searchNote, fetchShopHours }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
    screen.getByRole('button', { name: 'Try again' }).click()
    expect(fetchShopHours).toHaveBeenCalled()
  })

  it.each(['near me', 'coffee shops near me'])('offers current-location search for "%s"', searchValue => {
    mockState = { searchValue, features: [], entities: noEntities, closed: [] }
    render(<ShopSearch />)
    expect(screen.getByRole('link', { name: 'Shops near you' })).toHaveAttribute('href', '/?near=me')
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('keeps the current-location link when "near me" comes with an amenity', () => {
    mockState = { searchValue: 'wifi near me', features: [], entities: noEntities, closed: [], isNatural: true }
    render(<ShopSearch />)
    expect(screen.getByRole('link', { name: 'Shops near you' })).toHaveAttribute('href', '/?near=me')
  })

  it('looks up the location again when the page is already on nearby shops', () => {
    window.history.replaceState(null, '', '/?near=me')
    mockState = { searchValue: 'near me', features: [], entities: noEntities, closed: [], setSearchValue: vi.fn() }
    render(<ShopSearch />)
    fireEvent.click(screen.getByRole('link', { name: 'Shops near you' }))
    window.history.replaceState(null, '', '/')
    expect(currentPosition).toHaveBeenCalledOnce()
  })

  it('offers nearby shops only when the search could be a place', () => {
    mockState = { searchValue: 'heinz hall', features: [], entities: noEntities, closed: [] }
    const { rerender } = render(<ShopSearch />)
    expect(screen.getByText(/Shops near/)).toHaveTextContent('heinz hall')

    mockState = { searchValue: 'wifi and parking', features: [], entities: noEntities, closed: [], isNatural: true }
    rerender(<ShopSearch />)
    expect(screen.queryByText(/Shops near/)).toBeNull()
  })

  it('stays quiet before the user types', () => {
    mockState = { searchValue: '', features: [], entities: noEntities, closed: [] }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('does not call a search empty when only a roaster matches', () => {
    mockState = { searchValue: 'la prima', features: [], entities: { roasters: [{ name: 'La Prima', slug: 'la-prima' }], companies: [] }, closed: [] }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('keeps closed shops in the list, after the open ones', () => {
    const shop = (uuid: string) => ({ properties: { uuid } })
    mockState = { searchValue: '', features: [shop('a'), shop('b'), shop('c')], entities: noEntities, closed: ['a'] }
    render(<ShopSearch />)
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['b', 'c', 'a (closed)'])
  })
})
