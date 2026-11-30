import { describe, test, expect } from 'vitest'
import { AMENITY_KEYS, AMENITY_GROUPS, amenityMap, findAmenityConflict } from '@/lib/amenities'

describe('AMENITY_KEYS', () => {
  test('stays in sync with amenityMap', () => {
    expect(new Set(AMENITY_KEYS)).toEqual(new Set(Object.keys(amenityMap)))
  })

  test('has no duplicate entries', () => {
    expect(new Set(AMENITY_KEYS).size).toBe(AMENITY_KEYS.length)
  })
})

describe('AMENITY_GROUPS', () => {
  test('places every amenity in exactly one group', () => {
    const grouped = AMENITY_GROUPS.flatMap(g => g.keys)
    expect(grouped.length).toBe(AMENITY_KEYS.length)
    expect(new Set(grouped)).toEqual(new Set(AMENITY_KEYS))
  })
})

describe('findAmenityConflict', () => {
  test('flags two answers to a single-choice question', () => {
    expect(findAmenityConflict(['free_wifi', 'no_wifi', 'pastries'])?.label).toBe('Wi-Fi')
  })

  test('allows several answers to a multi-choice question', () => {
    expect(findAmenityConflict(['pastries', 'snacks', 'free_wifi'])).toBeUndefined()
  })
})
