const SHEET_VIEWPORT_FRACTION = 0.6

export const sheetOffset = () =>
  window.matchMedia('(min-width: 1024px)').matches ? 0 : (window.innerHeight * SHEET_VIEWPORT_FRACTION) / 2
