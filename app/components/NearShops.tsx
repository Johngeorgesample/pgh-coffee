'use client'

import useShopsStore, { useNearestShops } from '@/stores/coffeeShopsStore'
import ShopList from '@/app/components/ShopList'
import { AmenityFilterList } from '@/app/components/AmenityFilterList'
import { useDistanceUnits } from '@/hooks/useDistanceUnits'
import { metersToUnits } from '@/types/unit-types'

interface IProps {
  query: string
  label: string
  point: [number, number] | null
}

export default function NearShops({ label, point }: IProps) {
  const nearest = useNearestShops()
  const shopsLoaded = useShopsStore(s => s.allShops.features.length > 0)
  const units = useDistanceUnits()

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 sm:px-6">
      <div className="mt-20">
        {point ? (
          <>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">Shops near {label}</h2>
            <AmenityFilterList />
            {nearest.length > 0 ? (
              <ShopList
                coffeeShops={nearest.map(n => n.shop)}
                distances={nearest.map(n => metersToUnits(n.meters, units))}
                units={units}
              />
            ) : (
              shopsLoaded && <NoMatches />
            )}
          </>
        ) : (
          <p className="mt-6 text-center text-gray-700">{label}</p>
        )}
      </div>
    </div>
  )
}

function NoMatches() {
  const clearAmenityFilters = useShopsStore(s => s.clearAmenityFilters)
  const setOpenNow = useShopsStore(s => s.setOpenNow)
  const clear = () => {
    clearAmenityFilters()
    setOpenNow(false)
  }

  return (
    <div className="mt-6 text-center text-gray-500">
      <p className="font-medium text-gray-700">No shops match these filters</p>
      <button type="button" onClick={clear} className="mt-1 text-sm underline">
        Clear filters
      </button>
    </div>
  )
}
