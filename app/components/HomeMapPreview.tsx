import type { MapView } from '@/app/utils/ogMap'
import { MAP_CONSTANTS } from './map/mapLayerStyles'
import StaticMap from './map/StaticMap'

const { longitude: lng, latitude: lat, zoom } = MAP_CONSTANTS.INITIAL_VIEW
const PHONE_VIEW: MapView = { lng, lat, zoom, width: 640, height: 920 }
const TABLET_VIEW: MapView = { lng, lat, zoom, width: 1024, height: 1280 }

export default function HomeMapPreview() {
  return (
    <div
      data-testid="home-map-preview"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100vh-4rem)] overflow-hidden bg-[#292929] lg:hidden"
    >
      <StaticMap view={PHONE_VIEW} className="top-1/2 -translate-y-1/2 sm:hidden" />
      <StaticMap view={TABLET_VIEW} className="top-1/2 -translate-y-1/2 max-sm:hidden" />
    </div>
  )
}
