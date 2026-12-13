import type { MouseEvent } from 'react'

export const getGoogleMapsUrl = (coordinates: { latitude: number; longitude: number }) =>
  `https://www.google.com/maps?q=${coordinates.longitude},${coordinates.latitude}`

export const getMobileMapsUrl = (coordinates: [number, number], userAgent: string) => {
  const [lng, lat] = coordinates
  if (/iPhone|iPad|iPod/i.test(userAgent)) return `https://www.google.com/maps/dir/?api=1&destination=${lat}%2C${lng}`
  if (/Android/i.test(userAgent)) return `geo:0,0?q=${lat},${lng}`
  return null
}

export const openMobileMaps = (event: MouseEvent<HTMLAnchorElement>, coordinates: [number, number]) => {
  const url = getMobileMapsUrl(coordinates, navigator.userAgent)
  if (url) {
    event.currentTarget.href = url
    event.currentTarget.target = '_self'
  }
}

/**
 * Points at our own static-map proxy (CDN-cached) rather than Mapbox directly,
 * so repeat views don't each burn a Mapbox request. Returns null when the shop
 * has no real coordinates (utils default unset coords to [0, 0]) so we don't
 * render a map of the Atlantic.
 */
export const buildStaticMapUrl = (lng: number, lat: number) => {
  if (lng === 0 && lat === 0) return null
  return `/api/shops/static-map/${lng}/${lat}`
}
