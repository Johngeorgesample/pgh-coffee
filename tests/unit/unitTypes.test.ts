import { describe, test, expect } from 'vitest'
import { DEFAULT_UNITS, DISTANCE_UNITS, parseUnits } from '@/types/unit-types'

describe('parseUnits', () => {
  test('passes through the two real units', () => {
    expect(parseUnits('Miles')).toBe(DISTANCE_UNITS.Miles)
    expect(parseUnits('Meters')).toBe(DISTANCE_UNITS.Meters)
  })

  test('defaults when nothing is stored', () => {
    expect(parseUnits(null)).toBe(DEFAULT_UNITS)
    expect(parseUnits(undefined)).toBe(DEFAULT_UNITS)
  })

  test('defaults for legacy and unrecognized values', () => {
    expect(parseUnits('kilometers')).toBe(DEFAULT_UNITS)
    expect(parseUnits('miles')).toBe(DEFAULT_UNITS)
    expect(parseUnits('MILES')).toBe(DEFAULT_UNITS)
    expect(parseUnits('garbage')).toBe(DEFAULT_UNITS)
    expect(parseUnits('')).toBe(DEFAULT_UNITS)
  })
})
