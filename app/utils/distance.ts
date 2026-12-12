import { DISTANCE_UNITS, TUnits } from '@/types/unit-types'

export const roundDistance = ({ units, distance }: { units: TUnits; distance: number }) =>
  units === DISTANCE_UNITS.Miles ? Math.round(distance * 100) / 100 : Math.round(distance)

export const generateDistanceText = ({ units, distance }: { units: TUnits; distance: string }) => {
  const parsedDistance = parseFloat(distance)
  return `${roundDistance({ units, distance: parsedDistance })} ${units.toLowerCase()} away`
}
