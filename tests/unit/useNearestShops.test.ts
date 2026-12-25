// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import useShopsStore, { useNearestShops } from '@/stores/coffeeShopsStore'
import { TShop } from '@/types/shop-types'

const shop = (uuid: string, lng: number, amenities: string[] = []) =>
  ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [lng, 40.44] },
    properties: { uuid, name: uuid, neighborhood: 'Lawrenceville', address: uuid, amenities },
  }) as unknown as TShop

const near = shop('near', -79.99)
const farWithWifi = shop('far-wifi', -79.9, ['free_wifi'])
const morningOnly = [{ day_of_week: 2, opens_at: '07:00:00', closes_at: '11:00:00', spans_midnight: false }]

const nearestUuids = () => renderHook(() => useNearestShops()).result.current.map(n => n.shop.properties.uuid)

describe('useNearestShops', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-11-10T20:00:00Z'))
    useShopsStore.setState({
      allShops: { type: 'FeatureCollection', features: [farWithWifi, near] },
      nearPoint: [-79.99, 40.44],
      activeAmenityFilters: [],
      searchValue: 'Squirrel Hill',
      areaFilter: 'east-end',
      openNow: false,
      shopHours: { near: morningOnly },
    })
  })

  it('sorts by distance and ignores the search box and area filter', () => {
    expect(nearestUuids()).toEqual(['near', 'far-wifi'])
  })

  it('keeps only shops with every active amenity', () => {
    useShopsStore.setState({ activeAmenityFilters: ['free_wifi'] })
    expect(nearestUuids()).toEqual(['far-wifi'])
  })

  it('drops closed shops while open now is on', () => {
    useShopsStore.setState({ openNow: true })
    expect(nearestUuids()).toEqual(['far-wifi'])
  })
})
