import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ShopSearch from '@/app/components/ShopSearch'

const noEntities = { roasters: [], companies: [] }
const initialState = {
  searchValue: '',
  features: [] as unknown[],
  entities: noEntities as Record<string, unknown[]>,
  closed: [] as string[],
  activeAmenityFilters: [] as string[],
  allShops: { features: [{}] as unknown[] },
  shopsFailed: false,
}
let mockState = initialState
vi.mock('@/stores/coffeeShopsStore', () => ({
  __esModule: true,
  default: (selector: (s: unknown) => unknown) => selector(mockState),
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
vi.mock('next/dynamic', () => ({ default: () => () => null }))

describe('ShopSearch', () => {
  it('explains an empty result for a search', () => {
    mockState = { ...initialState, searchValue: 'zzz', features: [], entities: noEntities, closed: [] }
    render(<ShopSearch />)
    expect(screen.getByText(/Nothing matches/)).toHaveTextContent('zzz')
  })

  it('suppresses the empty-result notice for address and ZIP searches', () => {
    mockState = { ...initialState, searchValue: '5230 Centre Ave', features: [], entities: noEntities, closed: [] }
    const { rerender } = render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
    expect(screen.getByText(/Shops near/)).toHaveTextContent('5230 Centre Ave')

    mockState = { ...initialState, searchValue: '15299', features: [], entities: noEntities, closed: [] }
    rerender(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('does not claim nothing matches when the shops never loaded', () => {
    mockState = { ...initialState, searchValue: 'commonplace', allShops: { features: [] }, shopsFailed: true }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('says so when filters may be hiding the match', () => {
    mockState = { ...initialState, searchValue: 'biddle', activeAmenityFilters: ['restroom'] }
    render(<ShopSearch />)
    expect(screen.getByText(/Nothing matches/)).toHaveTextContent('with these filters')
  })

  it('stays quiet before the user types', () => {
    mockState = { ...initialState, searchValue: '', features: [], entities: noEntities, closed: [] }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('does not call a search empty when only a roaster matches', () => {
    mockState = { ...initialState, searchValue: 'la prima', features: [], entities: { roasters: [{ name: 'La Prima', slug: 'la-prima' }], companies: [] }, closed: [] }
    render(<ShopSearch />)
    expect(screen.queryByText(/Nothing matches/)).toBeNull()
  })

  it('keeps closed shops in the list, after the open ones', () => {
    const shop = (uuid: string) => ({ properties: { uuid } })
    mockState = { ...initialState, searchValue: '', features: [shop('a'), shop('b'), shop('c')], entities: noEntities, closed: ['a'] }
    render(<ShopSearch />)
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['b', 'c', 'a (closed)'])
  })
})
