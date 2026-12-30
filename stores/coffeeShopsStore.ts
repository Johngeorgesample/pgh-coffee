import { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { TFeatureCollection, TShop } from '@/types/shop-types'
import { extractZipCode, isZipQuery } from '@/app/utils/utils'
import { searchShops } from '@/app/utils/shopSearch'
import { areaForNeighborhood } from '@/app/utils/neighborhoodAreas'
import { isOpenNow, pittsburghNow, type HoursRow } from '@/app/utils/hours'
import { nearestShops } from '@/app/utils/shopsByDistance'

interface CoffeeShopsState {
  allShops: TFeatureCollection
  fetchCoffeeShops: () => Promise<void>
  currentShop: TShop
  setCurrentShop: (data: TShop) => void
  hoveredShop: TShop | null
  setHoveredShop: (shop: TShop | null) => void

  // Filters
  searchValue: string
  setSearchValue: (value: string) => void
  areaFilter: string | null
  setAreaFilter: (area: string) => void
  activeAmenityFilters: string[]
  toggleAmenityFilter: (amenity: string) => void
  clearAmenityFilters: () => void

  // Override for Company/Roaster pages that show a subset of shops
  overrideShops: TFeatureCollection | null
  setOverrideShops: (shops: TFeatureCollection | null) => void

  nearPoint: [number, number] | null
  setNearPoint: (point: [number, number] | null) => void

  visitedUUIDs: Set<string> | null
  fetchVisits: () => Promise<void>
  clearVisits: () => void
  setVisited: (uuid: string, visited: boolean) => void
  passportMode: boolean
  setPassportMode: (on: boolean) => void

  shopHours: Record<string, HoursRow[]> | null
  fetchShopHours: () => Promise<void>
  shopHoursFailed: boolean
  openNow: boolean
  setOpenNow: (on: boolean) => void
}

let shopsRequest: Promise<void> | null = null
let visitsRequest: Promise<void> | null = null
let hoursRequest: Promise<void> | null = null

const useCoffeeShopsStore = create<CoffeeShopsState>()(
  devtools(
    set => ({
      allShops: {
        type: 'FeatureCollection',
        features: [],
      },

      fetchCoffeeShops: () => {
        const { allShops } = useCoffeeShopsStore.getState()
        if (allShops.features.length > 0) {
          return Promise.resolve()
        }
        shopsRequest ??= (async () => {
          try {
            const response = await fetch('/api/shops/geojson')
            if (!response.ok) throw new Error(`Failed to fetch shops: ${response.status}`)
            const data: TFeatureCollection = await response.json()
            set({ allShops: data })
          } catch (error) {
            console.error('Error fetching coffee shops:', error)
          } finally {
            shopsRequest = null
          }
        })()
        return shopsRequest
      },

      currentShop: {} as TShop,
      setCurrentShop: (data: TShop) => set({ currentShop: data }),

      hoveredShop: null,
      setHoveredShop: shop => set({ hoveredShop: shop }),

      // Filters
      searchValue: '',
      setSearchValue: value => set({ searchValue: value, areaFilter: null }),
      areaFilter: null,
      setAreaFilter: area => set({ searchValue: area, areaFilter: area }),

      activeAmenityFilters: [],
      toggleAmenityFilter: amenity =>
        set(prev => ({
          activeAmenityFilters: prev.activeAmenityFilters.includes(amenity)
            ? prev.activeAmenityFilters.filter(a => a !== amenity)
            : [...prev.activeAmenityFilters, amenity],
        })),
      clearAmenityFilters: () => set({ activeAmenityFilters: [] }),

      overrideShops: null,
      setOverrideShops: shops => set({ overrideShops: shops }),

      nearPoint: null,
      setNearPoint: nearPoint => set({ nearPoint }),

      visitedUUIDs: null,
      fetchVisits: () => {
        visitsRequest ??= (async () => {
          try {
            const response = await fetch('/api/visits')
            if (!response.ok) throw new Error(`Failed to fetch visits: ${response.status}`)
            const visits: { shop: { uuid: string } | null }[] = await response.json()
            set({ visitedUUIDs: new Set(visits.flatMap(visit => visit.shop?.uuid ?? [])) })
          } catch (error) {
            console.error('Error fetching visits:', error)
          } finally {
            visitsRequest = null
          }
        })()
        return visitsRequest
      },
      clearVisits: () => set({ visitedUUIDs: null, passportMode: false }),
      setVisited: (uuid, visited) =>
        set(prev => {
          const next = new Set(prev.visitedUUIDs)
          if (visited) next.add(uuid)
          else next.delete(uuid)
          return { visitedUUIDs: next, passportMode: prev.passportMode && next.size > 0 }
        }),
      passportMode: false,
      setPassportMode: passportMode => set({ passportMode }),

      shopHours: null,
      shopHoursFailed: false,
      fetchShopHours: () => {
        if (useCoffeeShopsStore.getState().shopHours) return Promise.resolve()
        set({ shopHoursFailed: false })
        hoursRequest ??= (async () => {
          try {
            const response = await fetch('/api/shops/hours')
            if (!response.ok) throw new Error(`Failed to fetch shop hours: ${response.status}`)
            set({ shopHours: await response.json() })
          } catch (error) {
            console.error('Error fetching shop hours:', error)
            set({ shopHoursFailed: true })
          } finally {
            hoursRequest = null
          }
        })()
        return hoursRequest
      },
      openNow: false,
      setOpenNow: openNow => {
        set({ openNow })
        if (openNow) useCoffeeShopsStore.getState().fetchShopHours()
      },
    }),
    { name: 'ShopsStore' },
  ),
)

/**
 * Derives the displayed shops from allShops + filters + currentShop selection state.
 * When overrideShops is set (e.g. Company page), returns that instead.
 */
export function useDisplayedShops(): TFeatureCollection {
  const allShops = useCoffeeShopsStore(s => s.allShops)
  const searchValue = useCoffeeShopsStore(s => s.searchValue)
  const areaFilter = useCoffeeShopsStore(s => s.areaFilter)
  const activeAmenityFilters = useCoffeeShopsStore(s => s.activeAmenityFilters)
  const currentShop = useCoffeeShopsStore(s => s.currentShop)
  const overrideShops = useCoffeeShopsStore(s => s.overrideShops)
  const shopHours = useCoffeeShopsStore(s => s.shopHours)
  const fetchShopHours = useCoffeeShopsStore(s => s.fetchShopHours)

  const trimmedZip = isZipQuery(searchValue) ? searchValue.trim() : null
  const isTextSearch = !overrideShops && !areaFilter && !trimmedZip
  const search = isTextSearch ? searchShops(allShops.features, searchValue, shopHours) : null
  const candidates = search?.shops ?? allShops.features
  const isWaitingForHours = search?.isWaitingForHours ?? false
  useMinuteTick(search?.isAboutHours ?? false)

  useEffect(() => {
    if (isWaitingForHours) fetchShopHours()
  }, [isWaitingForHours, searchValue, fetchShopHours])

  return useMemo(() => {
    if (overrideShops) return overrideShops

    const filtered = candidates.filter(shop => {
      if (areaFilter) {
        if (areaForNeighborhood(shop.properties.neighborhood) !== areaFilter) return false
      } else if (trimmedZip) {
        if (extractZipCode(shop.properties.address) !== trimmedZip) return false
      }
      if (
        activeAmenityFilters.length > 0 &&
        !activeAmenityFilters.every(amenity => shop.properties.amenities?.includes(amenity))
      ) {
        return false
      }
      return true
    })

    // Mark selected shop, avoiding new objects when selected state is unchanged
    let anyChanged = false
    const features = filtered.map(shop => {
      const isSelected =
        shop.properties.address === currentShop?.properties?.address &&
        shop.properties.name === currentShop?.properties?.name

      if (shop.properties.selected === isSelected) return shop

      anyChanged = true
      return {
        ...shop,
        properties: {
          ...shop.properties,
          selected: isSelected,
        },
      }
    })

    return { ...allShops, features: anyChanged ? features : filtered }
  }, [
    allShops,
    candidates,
    trimmedZip,
    areaFilter,
    activeAmenityFilters,
    currentShop?.properties?.address,
    currentShop?.properties?.name,
    overrideShops,
  ])
}

export function useSearchNote() {
  const shops = useCoffeeShopsStore(s => s.allShops.features)
  const searchValue = useCoffeeShopsStore(s => s.searchValue)
  const areaFilter = useCoffeeShopsStore(s => s.areaFilter)
  const shopHours = useCoffeeShopsStore(s => s.shopHours)
  const shopHoursFailed = useCoffeeShopsStore(s => s.shopHoursFailed)
  if (areaFilter) return { note: null, isLoading: false, hasFailed: false }
  const { note, isWaitingForHours } = searchShops(shops, searchValue, shopHours)
  if (!isWaitingForHours) return { note, isLoading: false, hasFailed: false }
  return shopHoursFailed
    ? { note: 'Opening hours couldn’t be loaded', isLoading: false, hasFailed: true }
    : { note: 'Checking opening hours…', isLoading: true, hasFailed: false }
}

export function useIsNaturalSearch() {
  const shops = useCoffeeShopsStore(s => s.allShops.features)
  const searchValue = useCoffeeShopsStore(s => s.searchValue)
  const areaFilter = useCoffeeShopsStore(s => s.areaFilter)
  const shopHours = useCoffeeShopsStore(s => s.shopHours)
  return !areaFilter && searchShops(shops, searchValue, shopHours).isNatural
}

export function useIsClosed() {
  const openNow = useCoffeeShopsStore(s => s.openNow)
  const shopHours = useCoffeeShopsStore(s => s.shopHours)
  const minute = useMinuteTick(openNow)

  return useMemo(() => {
    const now = pittsburghNow()
    return (uuid: string) => openNow && !!shopHours?.[uuid] && !isOpenNow(shopHours[uuid], now)
  }, [openNow, shopHours, minute])
}

export function useNearestShops() {
  const allShops = useCoffeeShopsStore(s => s.allShops)
  const nearPoint = useCoffeeShopsStore(s => s.nearPoint)
  const activeAmenityFilters = useCoffeeShopsStore(s => s.activeAmenityFilters)
  const isClosed = useIsClosed()

  return useMemo(() => {
    if (!nearPoint) return []
    const candidates = allShops.features.filter(
      shop =>
        !isClosed(shop.properties.uuid) &&
        activeAmenityFilters.every(amenity => shop.properties.amenities?.includes(amenity)),
    )
    return nearestShops(candidates, nearPoint)
  }, [allShops, nearPoint, activeAmenityFilters, isClosed])
}

function useMinuteTick(enabled: boolean) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => setTick(t => t + 1), 60_000)
    return () => clearInterval(id)
  }, [enabled])
  return tick
}

export default useCoffeeShopsStore
