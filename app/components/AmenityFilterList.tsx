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

const COLLAPSED_COUNT = 6

export const AmenityFilterList = ({ activeOnly = false }: { activeOnly?: boolean }) => {
  const plausible = useAnalytics()
  const [isExpanded, setIsExpanded] = useState(false)
  const activeAmenityFilters = useShopsStore(s => s.activeAmenityFilters)
  const toggleAmenityFilter = useShopsStore(s => s.toggleAmenityFilter)

  const handleAmenityClick = (amenity: string) => {
    toggleAmenityFilter(amenity)
    plausible('filterByAmenity', {
      props: {
        amenity,
      },
    })
  }

  const isShown = (amenity: string, index: number) =>
    activeAmenityFilters.includes(amenity) || (!activeOnly && (isExpanded || index < COLLAPSED_COUNT))

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {amenities.filter(isShown).map((amenity, index) => {
        const isNewlyRevealed = isExpanded && index >= COLLAPSED_COUNT

        return (
          <span
            key={amenity}
            className={isNewlyRevealed
              ? 'animate-amenity-chip-enter delay-[var(--stagger-delay)] motion-reduce:animate-amenity-chip-fade motion-reduce:delay-0'
              : undefined}
            style={isNewlyRevealed
              ? { '--stagger-delay': `${(index - COLLAPSED_COUNT) * 25}ms` } as CSSProperties
              : undefined}
          >
            <AmenityChip
              amenity={amenity}
              active={activeAmenityFilters.includes(amenity)}
              onClick={() => handleAmenityClick(amenity)}
            />
          </span>
        )
      })}
      {!isExpanded && !activeOnly && (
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
