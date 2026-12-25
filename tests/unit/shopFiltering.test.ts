// @vitest-environment jsdom
import { describe, test, expect, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import useCoffeeShopsStore, { useDisplayedShops } from '@/stores/coffeeShopsStore'
import { TShop } from '@/types/shop-types'

const makeShop = (overrides: Partial<TShop['properties']> & { name: string; neighborhood: string; address: string }) =>
  ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-80, 40.4] },
    properties: overrides,
  }) as unknown as TShop

const names = () => renderHook(() => useDisplayedShops()).result.current.features.map(f => f.properties.name)

describe('shop search filtering', () => {
  beforeEach(() => {
    useCoffeeShopsStore.setState({
      searchValue: '',
      areaFilter: null,
      activeAmenityFilters: [],
      overrideShops: null,
      allShops: {
        type: 'FeatureCollection',
        features: [
          makeShop({
            name: 'Convive',
            neighborhood: 'North Shore',
            address: '100 Federal St, Pittsburgh, PA 15212',
            company: { id: 'c1', name: 'Convive Coffee', slug: 'convive-coffee' } as TShop['properties']['company'],
          }),
          makeShop({
            name: 'Dynamic Coffee on Hamilton',
            neighborhood: 'Larimer',
            address: '6535 Hamilton Ave, Pittsburgh, PA 15206',
            company: { id: 'c2', name: 'Dynamic Coffee', slug: 'dynamic-coffee' } as TShop['properties']['company'],
            roaster: { name: 'Dynamic Coffee Roasters', slug: 'dynamic-coffee-roasters', inHouse: true },
          }),
          makeShop({
            name: 'White Whale Bookstore',
            neighborhood: 'Bloomfield',
            address: '4754 Liberty Ave, Pittsburgh, PA 15224',
            roaster: { name: 'Commonplace Coffee', slug: 'commonplace', inHouse: false },
          }),
          makeShop({
            name: 'Brewberry',
            neighborhood: 'East Liberty',
            address: '6119 Penn Ave, Pittsburgh, PA 15206',
          }),
        ],
      },
    })
  })

  test('matches shops by company name when shop name omits the suffix', () => {
    useCoffeeShopsStore.getState().setSearchValue('convive coffee')
    expect(names()).toEqual(['Convive'])
  })

  test('matches shops by in-house roaster name without pulling in wholesale accounts', () => {
    useCoffeeShopsStore.getState().setSearchValue('dynamic roasters')
    expect(names()).toEqual(['Dynamic Coffee on Hamilton'])

    useCoffeeShopsStore.getState().setSearchValue('commonplace')
    expect(names()).toEqual([])
  })

  test('matches 5-digit ZIP queries against shop addresses without polluting text searches', () => {
    useCoffeeShopsStore.getState().setSearchValue('15206')
    expect(names()).toEqual(['Dynamic Coffee on Hamilton', 'Brewberry'])

    useCoffeeShopsStore.getState().setSearchValue('pa')
    expect(names()).toEqual([])
  })
})
