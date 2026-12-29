import type { MapView } from '@/app/utils/ogMap'
import { MAP_CONSTANTS } from './mapLayerStyles'

const { longitude: lng, zoom } = MAP_CONSTANTS.INITIAL_VIEW

export const PHONE_VIEW: MapView = { lng, lat: 40.470784, zoom, width: 640, height: 460 }
export const TABLET_VIEW: MapView = { lng, lat: 40.483842, zoom, width: 1024, height: 660 }
