import type { CSSProperties } from 'react'
import Image from 'next/image'
import useShopsStore, { useDisplayedShops } from '@/stores/coffeeShopsStore'
import { MapView, staticMapUrl, toMapPixel } from '@/app/utils/ogMap'
import { MAP_CONSTANTS } from './mapLayerStyles'

const { DEFAULT_COLOR, SELECTED_COLOR } = MAP_CONSTANTS.CIRCLE_PAINT
const SELECTED_BORDER = 2

const pinRadius = (zoom: number) => zoom - 4

function Pins({ view }: { view: MapView }) {
  const { features } = useDisplayedShops()
  const selected = useShopsStore(s => s.currentShop)?.geometry?.coordinates

  const pin = ([lng, lat]: number[]) => {
    const { left, top } = toMapPixel(view, lng, lat)
    return { cx: left, cy: top }
  }

  return (
    <svg className="absolute inset-0 size-full" fill={DEFAULT_COLOR}>
      {features.map(({ geometry, properties }) => (
        <circle key={properties.uuid} {...pin(geometry.coordinates)} r={pinRadius(view.zoom)} />
      ))}
      {selected && <circle {...pin(selected)} r={pinRadius(view.zoom) + SELECTED_BORDER} fill={SELECTED_COLOR} />}
    </svg>
  )
}

interface StaticMapProps {
  view: MapView
  className: string
  style?: CSSProperties
}

export default function StaticMap({ view, className, style }: StaticMapProps) {
  const { width, height } = view

  return (
    <div className={`absolute left-1/2 -translate-x-1/2 ${className}`} style={{ width, height, ...style }}>
      <Image src={staticMapUrl(view, process.env.MAPBOX_ACCESS_TOKEN ?? '')} alt="" fill sizes={`${width}px`} />
      <Pins view={view} />
    </div>
  )
}
