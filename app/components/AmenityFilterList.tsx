'use client'

import { useState, type CSSProperties } from 'react'
import { Plus } from 'lucide-react'
import { useAnalytics } from '@/hooks'

import useShopsStore from '@/stores/coffeeShopsStore'
import AmenityChip from './AmenityChip'

// @TODO sort by prevalence
const amenities = [
  'free_wifi',
  'onsite_parking',
  'street_parking',
  'garage_nearby',
  'pastries',
  'snacks',
  'full_food_menu',
  'dogs_inside',
  'dogs_patio',
  'patio_seating',
  'sidewalk_seating',
  'outlets_abundant',
  'seating_spacious',
  'seating_moderate',
  'seating_tight',
  'restroom',
]

export const AmenityFilterList = () => {
  const plausible = useAnalytics()
  const [isExpanded, setIsExpanded] = useState(false)
  const activeAmenityFilters = useShopsStore(s => s.activeAmenityFilters)
  const activeFilterSet = new Set(activeAmenityFilters)
  const toggleAmenityFilter = useShopsStore(s => s.toggleAmenityFilter)

  const handleAmenityClick = (amenity: string) => {
    toggleAmenityFilter(amenity)
    plausible('filterByAmenity', {
      props: {
        amenity,
      },
    })
  }

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {(isExpanded ? amenities : amenities.slice(0, 6)).map((amenity, index) => {
        const isNewlyRevealed = isExpanded && index >= 6

        return (
          <span
            key={amenity}
            className={isNewlyRevealed
              ? 'animate-amenity-chip-enter delay-[var(--stagger-delay)] motion-reduce:animate-amenity-chip-fade motion-reduce:delay-0'
              : undefined}
            style={isNewlyRevealed
              ? { '--stagger-delay': `${(index - 6) * 25}ms` } as CSSProperties
              : undefined}
          >
            <AmenityChip
              amenity={amenity}
              active={activeFilterSet.has(amenity)}
              onClick={() => handleAmenityClick(amenity)}
            />
          </span>
        )
      })}
      {!isExpanded && (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-200 transition ease-out active:scale-95"
          onClick={() => setIsExpanded(true)}
        >
          <Plus className="size-5" />
          More
        </button>
      )}
    </div>
  )
}
