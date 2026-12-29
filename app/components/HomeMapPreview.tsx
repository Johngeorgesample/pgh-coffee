import Image from 'next/image'
import { useDisplayedShops } from '@/stores/coffeeShopsStore'
import { MapView, staticMapUrl, toMapPixel } from '@/app/utils/ogMap'
import { MAP_CONSTANTS } from './map/mapLayerStyles'

const { longitude: lng, latitude: lat, zoom } = MAP_CONSTANTS.INITIAL_VIEW
const PHONE_VIEW: MapView = { lng, lat, zoom, width: 640, height: 920 }
const TABLET_VIEW: MapView = { lng, lat, zoom, width: 1024, height: 1280 }
const PIN_RADIUS = 8

function Pins({ view }: { view: MapView }) {
  const { features } = useDisplayedShops()

  return (
    <svg className="absolute inset-0 size-full" fill={MAP_CONSTANTS.CIRCLE_PAINT.DEFAULT_COLOR}>
      {features.map(({ geometry, properties }) => {
        const { left, top } = toMapPixel(view, geometry.coordinates[0], geometry.coordinates[1])
        return <circle key={properties.uuid} cx={left} cy={top} r={PIN_RADIUS} />
      })}
    </svg>
  )
}

function StaticMap({ view, className }: { view: MapView; className: string }) {
  const { width, height } = view

  return (
    <div
      className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${className}`}
      style={{ width, height }}
    >
      <Image src={staticMapUrl(view, process.env.MAPBOX_ACCESS_TOKEN ?? '')} alt="" fill sizes={`${width}px`} />
      <Pins view={view} />
    </div>
  )
}

export default function HomeMapPreview() {
  return (
    <div
      data-testid="home-map-preview"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100vh-4rem)] overflow-hidden bg-[#292929] lg:hidden"
    >
      <StaticMap view={PHONE_VIEW} className="sm:hidden" />
      <StaticMap view={TABLET_VIEW} className="max-sm:hidden" />
    </div>
  )
}
