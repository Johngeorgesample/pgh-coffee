'use client'

import type { ComponentProps } from 'react'
import { Source, Layer } from 'react-map-gl'
import {
  NEAR_POINT_PAINT,
  SHOP_BORDER_PAINT,
  SHOP_DOT_PAINT,
  SHOP_POINT_LAYER_ID,
  VISITED_GLOW_PAINT,
} from './mapLayerStyles'

interface ShopMapLayersProps {
  shops: ComponentProps<typeof Source>['data']
  nearPoint: [number, number] | null
}

export default function ShopMapLayers({ shops, nearPoint }: ShopMapLayersProps) {
  return (
    <>
      <Source id="my-data" type="geojson" data={shops}>
        <Layer id="visited-glow" type="circle" paint={VISITED_GLOW_PAINT} />
        <Layer id="shop-border" type="circle" paint={SHOP_BORDER_PAINT} />
        <Layer id={SHOP_POINT_LAYER_ID} type="circle" paint={SHOP_DOT_PAINT} />
      </Source>

      {nearPoint && (
        <Source id="near-point" type="geojson" data={{ type: 'Point', coordinates: nearPoint }}>
          <Layer id="near-point" type="circle" paint={NEAR_POINT_PAINT} />
        </Source>
      )}
    </>
  )
}
