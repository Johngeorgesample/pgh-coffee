import type { CircleLayerSpecification } from 'mapbox-gl'

export const SHOP_POINT_LAYER_ID = 'myPoint'

export const MAP_CONSTANTS = {
  INITIAL_VIEW: {
    longitude: -79.99585,
    latitude: 40.440742,
    zoom: 12,
  },
  STATIC_PREVIEW_ZOOM: 14,
  CIRCLE_PAINT: {
    SELECTED_COLOR: '#fff',
    DEFAULT_COLOR: '#FDE047',
    MUTED_COLOR: '#78716C',
    MUTED_OPACITY: 0.45,
    VISITED_GLOW_OPACITY: 0.3,
    ZOOM_LEVELS: [
      { zoom: 8, radius: 4 },
      { zoom: 12, radius: 8 },
      { zoom: 16, radius: 12 },
    ],
  },
} as const

type CirclePaint = NonNullable<CircleLayerSpecification['paint']>

export const VISITED_GLOW_PAINT: CirclePaint = {
  'circle-color': MAP_CONSTANTS.CIRCLE_PAINT.DEFAULT_COLOR,
  'circle-blur': 1,
  'circle-opacity': [
    'case',
    ['boolean', ['get', 'visited'], false],
    MAP_CONSTANTS.CIRCLE_PAINT.VISITED_GLOW_OPACITY,
    0,
  ],
  'circle-radius': [
    'interpolate',
    ['linear'],
    ['zoom'],
    ...MAP_CONSTANTS.CIRCLE_PAINT.ZOOM_LEVELS.flatMap(({ zoom, radius }) => [zoom, radius + 8]),
  ],
}

export const SHOP_BORDER_PAINT: CirclePaint = {
  'circle-color': [
    'case',
    ['boolean', ['get', 'hovered'], false],
    '#ffffff',
    ['boolean', ['get', 'selected'], false],
    '#ffffff',
    'transparent',
  ],
  'circle-radius': [
    'interpolate',
    ['linear'],
    ['zoom'],
    ...MAP_CONSTANTS.CIRCLE_PAINT.ZOOM_LEVELS.flatMap(({ zoom, radius }) => [zoom, radius + 2]),
  ],
}

export const SHOP_DOT_PAINT: CirclePaint = {
  'circle-color': [
    'case',
    ['boolean', ['get', 'hovered'], false],
    '#FDE047',
    ['boolean', ['get', 'selected'], false],
    MAP_CONSTANTS.CIRCLE_PAINT.SELECTED_COLOR,
    ['boolean', ['get', 'muted'], false],
    MAP_CONSTANTS.CIRCLE_PAINT.MUTED_COLOR,
    MAP_CONSTANTS.CIRCLE_PAINT.DEFAULT_COLOR,
  ],
  'circle-opacity': [
    'case',
    ['boolean', ['get', 'hovered'], false],
    1,
    ['boolean', ['get', 'selected'], false],
    1,
    ['boolean', ['get', 'muted'], false],
    MAP_CONSTANTS.CIRCLE_PAINT.MUTED_OPACITY,
    1,
  ],
  'circle-radius': [
    'interpolate',
    ['linear'],
    ['zoom'],
    ...MAP_CONSTANTS.CIRCLE_PAINT.ZOOM_LEVELS.flatMap(({ zoom, radius }) => [zoom, radius]),
  ],
}

export const NEAR_POINT_PAINT: CirclePaint = {
  'circle-color': '#3B82F6',
  'circle-radius': 8,
  'circle-stroke-color': '#fff',
  'circle-stroke-width': 3,
}
