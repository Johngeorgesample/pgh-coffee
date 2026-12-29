import { shiftSouth } from '@/app/utils/ogMap'
import { MAP_CONSTANTS } from './map/mapLayerStyles'
import { sheetOffset } from './map/sheetOffset'
import StaticMap from './map/StaticMap'

const PHONE = { width: 640, height: 920, pinTop: 170 }
const TABLET = { width: 1024, height: 1280, pinTop: 240 }

interface ShopMapProps {
  coordinates: [number, number]
  size: typeof PHONE
  className: string
}

function ShopMap({ coordinates: [lng, lat], size: { width, height, pinTop }, className }: ShopMapProps) {
  const zoom = MAP_CONSTANTS.STATIC_PREVIEW_ZOOM
  const view = { lng, lat: shiftSouth(lat, zoom, height / 2 - pinTop), zoom, width, height }

  return (
    <StaticMap view={view} className={className} style={{ top: `calc(50vh - 2rem - ${sheetOffset() + pinTop}px)` }} />
  )
}

export default function ShopMapPreview({ coordinates }: { coordinates: [number, number] }) {
  return (
    <div
      data-testid="shop-map-preview"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100vh-4rem)] overflow-hidden bg-[#292929] lg:hidden"
    >
      <ShopMap coordinates={coordinates} size={PHONE} className="sm:hidden" />
      <ShopMap coordinates={coordinates} size={TABLET} className="max-sm:hidden" />
    </div>
  )
}
