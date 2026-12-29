'use client'

import { RefObject, useCallback, useEffect, useRef, useState } from 'react'
import type { MapRef } from 'react-map-gl'
import { getFeatureBounds } from '@/app/utils/utils'
import { useNearestShops } from '@/stores/coffeeShopsStore'
import type { TFeatureCollection, TShop } from '@/types/shop-types'

const SHEET_VIEWPORT_FRACTION = 0.6

const offsetAboveSheet = (): [number, number] =>
  window.matchMedia('(min-width: 1024px)').matches ? [0, 0] : [0, (-window.innerHeight * SHEET_VIEWPORT_FRACTION) / 2]

function fitToShops(map: ReturnType<MapRef['getMap']>, shops: TShop[]) {
  const located = shops.filter(({ geometry: { coordinates: [lng, lat] } }) => lng !== 0 && lat !== 0)
  if (located.length === 0) return false
  map.fitBounds([...getFeatureBounds(located)], { padding: 80, maxZoom: 15, duration: 1000 })
  return true
}

interface UseMapViewportSyncParams {
  mapRef: RefObject<MapRef | null>
  currentShopCoordinates: [number, number]
  displayedShops: TFeatureCollection
  overrideShops: TFeatureCollection | null
  nearPoint: [number, number] | null
  selectedUuid?: string
}

export function useMapViewportSync({
  mapRef,
  currentShopCoordinates,
  displayedShops,
  overrideShops,
  nearPoint,
  selectedUuid,
}: UseMapViewportSyncParams) {
  // Depend on the coordinates themselves, not the array: callers build a fresh
  // literal every render, which otherwise re-ran the 1s flyTo on unrelated state
  // changes (typing in search) and yanked the map back off wherever it was.
  const [currentLongitude, currentLatitude] = currentShopCoordinates ?? []

  const panToCurrentShop = useCallback(() => {
    if (!currentLongitude || !currentLatitude || !mapRef.current) return

    mapRef.current.flyTo({
      center: [currentLongitude, currentLatitude],
      offset: offsetAboveSheet(),
      zoom: mapRef.current.getZoom(),
      bearing: 0,
      pitch: 0,
      duration: 1000,
      essential: true,
    })
  }, [currentLongitude, currentLatitude, mapRef])

  useEffect(panToCurrentShop, [panToCurrentShop])

  const fitToOverrideShops = useCallback(() => {
    if (!overrideShops?.features.length || !mapRef.current) return
    mapRef.current.fitBounds([...getFeatureBounds(overrideShops.features)], { padding: 80, maxZoom: 15, duration: 1000 })
  }, [overrideShops, mapRef])

  useEffect(fitToOverrideShops, [fitToOverrideShops])

  const nearest = useNearestShops()
  const [lng, lat] = nearPoint ?? []
  const [west, south, east, north] =
    nearPoint && !selectedUuid && nearest.length ? getFeatureBounds(nearest.map(n => n.shop)) : []

  const fitToNearPoint = useCallback(() => {
    if (
      lng === undefined ||
      lat === undefined ||
      west === undefined ||
      south === undefined ||
      east === undefined ||
      north === undefined ||
      !mapRef.current
    ) {
      return
    }
    mapRef.current.fitBounds(
      [Math.min(west, lng), Math.min(south, lat), Math.max(east, lng), Math.max(north, lat)],
      { padding: 80, maxZoom: 15, duration: 1000 },
    )
  }, [lng, lat, west, south, east, north, mapRef])

  useEffect(fitToNearPoint, [fitToNearPoint])

  const [mapLoaded, setMapLoaded] = useState(false)
  const fittedToArea = useRef(false)
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (fittedToArea.current || !mapLoaded || !map) return
    if (!new URLSearchParams(window.location.search).has('neighborhood')) return
    fittedToArea.current = fitToShops(map, displayedShops.features)
  }, [mapLoaded, displayedShops, mapRef])

  const syncOnLoad = () => {
    setMapLoaded(true)
    // The ref is still null when the first pan effect runs on a direct shop URL
    panToCurrentShop()
    fitToOverrideShops()
    fitToNearPoint()
  }

  return { syncOnLoad }
}
