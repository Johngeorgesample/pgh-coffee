'use client'

import { useRef, useMemo, useState, useCallback } from 'react'
import Map, { MapRef } from 'react-map-gl'
import { MapMouseEvent } from 'mapbox-gl'
import type { ErrorEvent, MapLayerMouseEvent } from 'react-map-gl'
import { useShopSelection, useShopsInView } from '@/hooks'
import useShopsStore, { useDisplayedShops, useIsClosed } from '@/stores/coffeeShopsStore'
import MapChips from './MapChips'
import LoadNotice from './LoadNotice'
import ShopsLoadNotice from './ShopsLoadNotice'
import ShopMapLayers from './map/ShopMapLayers'
import MapPopups, { type HoverPopupInfo } from './map/MapPopups'
import { MAP_CONSTANTS, SHOP_POINT_LAYER_ID } from './map/mapLayerStyles'
import { useMapViewportSync } from './map/useMapViewportSync'

interface MapContainerProps {
  currentShopCoordinates: [number, number]
  onBrowseShops: () => void
}

export default function MapContainer({ currentShopCoordinates, onBrowseShops }: MapContainerProps) {
  const displayedShops = useDisplayedShops()
  const hoveredShop = useShopsStore(s => s.hoveredShop)
  const currentShop = useShopsStore(s => s.currentShop)
  const overrideShops = useShopsStore(s => s.overrideShops)
  const nearPoint = useShopsStore(s => s.nearPoint)
  const visitedUUIDs = useShopsStore(s => s.visitedUUIDs)
  const passportMode = useShopsStore(s => s.passportMode)
  const isClosed = useIsClosed()
  const { handleShopSelect } = useShopSelection()
  const mapRef = useRef<MapRef | null>(null)
  const hoveredUUID = hoveredShop?.properties?.uuid || null
  const selectedUuid = currentShop?.properties?.uuid

  const [popupInfo, setPopupInfo] = useState<HoverPopupInfo | null>(null)
  const [zoomLevel, setZoomLevel] = useState<number>(MAP_CONSTANTS.INITIAL_VIEW.zoom)
  const [mapStatus, setMapStatus] = useState<'loading' | 'loaded' | 'failed'>('loading')
  const showAllPopups = zoomLevel > 15

  const { shopsInView, updateBounds } = useShopsInView(displayedShops.features, showAllPopups)
  const { syncOnLoad } = useMapViewportSync({
    mapRef,
    currentShopCoordinates,
    displayedShops,
    overrideShops,
    nearPoint,
    selectedUuid,
  })

  const shopsWithHoverState = useMemo(() => {
    if (!displayedShops?.features) return displayedShops

    return {
      ...displayedShops,
      features: displayedShops.features.map(shop => {
        const visited = passportMode && !!visitedUUIDs?.has(shop.properties.uuid)
        return {
          ...shop,
          properties: {
            uuid: shop.properties.uuid,
            selected: shop.properties.selected,
            hovered: hoveredUUID === shop.properties.uuid,
            visited,
            muted: (passportMode && !visited) || isClosed(shop.properties.uuid),
          },
        }
      }),
    }
  }, [displayedShops, hoveredUUID, passportMode, visitedUUIDs, isClosed])

  const findShop = useCallback(
    (features: GeoJSON.Feature[] | undefined) => {
      const uuid = features?.[0]?.properties?.uuid
      if (!uuid) return null
      return displayedShops.features.find(shop => shop.properties.uuid === uuid) ?? null
    },
    [displayedShops.features],
  )

  const queryShopAtPoint = (point: MapLayerMouseEvent['point']) => {
    const map = mapRef.current?.getMap()
    if (!map?.getLayer(SHOP_POINT_LAYER_ID)) return null
    return findShop(
      map.queryRenderedFeatures(point, { layers: [SHOP_POINT_LAYER_ID] }) as unknown as GeoJSON.Feature[] | undefined,
    )
  }

  const handleMouseMove = useCallback(
    (event: MapLayerMouseEvent) => {
      if (showAllPopups) return

      const shop = findShop(event.features as unknown as GeoJSON.Feature[] | undefined)
      if (!shop || shop.properties.uuid === selectedUuid) {
        setPopupInfo(null)
        return
      }

      setPopupInfo({
        longitude: shop.geometry.coordinates[0],
        latitude: shop.geometry.coordinates[1],
        name: shop.properties.name,
        neighborhood: shop.properties.neighborhood,
        photo: shop.properties.photo || null,
        uuid: shop.properties.uuid,
      })
    },
    [findShop, selectedUuid, showAllPopups],
  )

  const handleMouseLeave = useCallback(() => {
    setPopupInfo(null)
  }, [])

  const handleMapClick = (event: MapMouseEvent) => {
    setPopupInfo(null)
    const shop = queryShopAtPoint(event.point)
    if (shop) handleShopSelect(shop)
  }

  const handleMapError = ({ error }: ErrorEvent) => {
    console.error(error)
    setMapStatus(status => (status === 'loaded' ? status : 'failed'))
  }

  return (
    <div data-testid="map-container" className="relative w-full h-[calc(100vh-64px)] lg:w-2/3 overflow-hidden bg-[#191a1a]">
      <MapChips />
      <div className="absolute left-1/2 top-20 z-10 w-72 -translate-x-1/2">
        {mapStatus === 'failed' ? (
          <LoadNotice message="The map didn’t load." action="Browse the shop list" onAction={onBrowseShops} />
        ) : (
          <ShopsLoadNotice />
        )}
      </div>
      <Map
        mapboxAccessToken={process.env.MAPBOX_ACCESS_TOKEN}
        initialViewState={MAP_CONSTANTS.INITIAL_VIEW}
        cursor="pointer"
        mapStyle="mapbox://styles/mapbox/dark-v11"
        onClick={handleMapClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onError={handleMapError}
        onLoad={e => {
          setMapStatus('loaded')
          updateBounds(e)
          syncOnLoad()
        }}
        onZoomEnd={e => setZoomLevel(e.viewState.zoom)}
        onMoveEnd={updateBounds}
        interactiveLayerIds={[SHOP_POINT_LAYER_ID]}
        ref={mapRef}
      >
        <ShopMapLayers shops={shopsWithHoverState} nearPoint={nearPoint} />
        <MapPopups
          showAllPopups={showAllPopups}
          shopsInView={shopsInView}
          displayedShops={displayedShops.features}
          selectedUuid={selectedUuid}
          popupInfo={popupInfo}
          onSelectShop={handleShopSelect}
        />
      </Map>
    </div>
  )
}
