import { expect, it } from 'vitest'
import { toMapPixel } from '@/app/utils/ogMap'
import { MAP_CONSTANTS } from '@/app/components/map/mapLayerStyles'
import { PHONE_VIEW, TABLET_VIEW } from '@/app/components/map/homeMapViews'

it.each([PHONE_VIEW, TABLET_VIEW])('puts the live map center on the bottom edge of the $width px preview', view => {
  const { longitude, latitude } = MAP_CONSTANTS.INITIAL_VIEW
  const { left, top } = toMapPixel(view, longitude, latitude)

  expect(left).toBeCloseTo(view.width / 2, 0)
  expect(top).toBeCloseTo(view.height, 0)
})
