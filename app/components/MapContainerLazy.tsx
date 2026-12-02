'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

const MapContainer = dynamic(() => import('./MapContainer'), {
  ssr: false,
  loading: () => <MapPlaceholder />,
})

// Matches MapContainer's outer layout exactly so deferring the mount doesn't
// shift the panel or cause a layout jump (CLS). Dark fill mirrors the
// mapbox dark-v11 style so the swap-in is visually seamless.
function MapPlaceholder() {
  return (
    <div
      data-testid="map-placeholder"
      aria-hidden="true"
      className="w-full h-[calc(100vh-64px)] lg:w-2/3 overflow-hidden bg-[#191a1a]"
    />
  )
}

interface MapContainerLazyProps {
  currentShopCoordinates: [number, number]
  sheetPresented?: boolean
}

const INTERACTION_EVENTS = ['pointerdown', 'touchstart', 'keydown'] as const

export default function MapContainerLazy({ currentShopCoordinates, sheetPresented = true }: MapContainerLazyProps) {
  const [ready, setReady] = useState(false)
  const hasCoordinates = Boolean(currentShopCoordinates?.[0] && currentShopCoordinates?.[1])

  useEffect(() => {
    if (ready) return

    const isLargeViewport =
      typeof window.matchMedia !== 'function' || window.matchMedia('(min-width: 1024px)').matches

    // On mobile, the bottom sheet covers the map on initial load. Deferring
    // Mapbox (~357 KB JS + WebGL init) until the first user interaction or
    // sheet dismissal keeps the main thread responsive during initial load.
    if (!isLargeViewport && sheetPresented && !hasCoordinates) {
      const activate = () => setReady(true)
      INTERACTION_EVENTS.forEach(event =>
        window.addEventListener(event, activate, { once: true, passive: true, capture: true }),
      )
      return () => {
        INTERACTION_EVENTS.forEach(event => window.removeEventListener(event, activate, { capture: true }))
      }
    }

    const ric = window.requestIdleCallback
    if (typeof ric === 'function') {
      const handle = ric(() => setReady(true), { timeout: 2000 })
      return () => window.cancelIdleCallback?.(handle)
    }
    const timer = window.setTimeout(() => setReady(true), 200)
    return () => window.clearTimeout(timer)
  }, [ready, sheetPresented, hasCoordinates])

  if (!ready) return <MapPlaceholder />

  return <MapContainer currentShopCoordinates={currentShopCoordinates} />
}
