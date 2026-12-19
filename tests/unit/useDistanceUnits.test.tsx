import { act, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { setDistanceUnits, useDistanceUnits } from '@/hooks/useDistanceUnits'
import { DEFAULT_UNITS, DISTANCE_UNITS, DISTANCE_UNITS_STORAGE_KEY, TUnits } from '@/types/unit-types'

let renderedUnits: TUnits[] = []

function UnitsProbe() {
  const units = useDistanceUnits()
  renderedUnits.push(units)
  return <span>{units}</span>
}

describe('useDistanceUnits', () => {
  beforeEach(() => {
    window.localStorage.clear()
    renderedUnits = []
  })

  it('uses the default unit on server render', () => {
    window.localStorage.setItem(DISTANCE_UNITS_STORAGE_KEY, DISTANCE_UNITS.Meters)
    expect(renderToString(<UnitsProbe />)).toContain(DEFAULT_UNITS)
  })

  it('reads stored units synchronously on the client and responds to storage events', () => {
    window.localStorage.setItem(DISTANCE_UNITS_STORAGE_KEY, DISTANCE_UNITS.Meters)
    render(<UnitsProbe />)
    expect(renderedUnits[0]).toBe(DISTANCE_UNITS.Meters)
    expect(screen.getByText(DISTANCE_UNITS.Meters)).toBeInTheDocument()

    window.localStorage.setItem(DISTANCE_UNITS_STORAGE_KEY, DISTANCE_UNITS.Miles)
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DISTANCE_UNITS_STORAGE_KEY }))
    })
    expect(screen.getByText(DISTANCE_UNITS.Miles)).toBeInTheDocument()
  })

  it('persists and notifies same-tab subscribers via setDistanceUnits', () => {
    render(<UnitsProbe />)
    expect(screen.getByText(DEFAULT_UNITS)).toBeInTheDocument()

    act(() => {
      setDistanceUnits(DISTANCE_UNITS.Meters)
    })

    expect(window.localStorage.getItem(DISTANCE_UNITS_STORAGE_KEY)).toBe(DISTANCE_UNITS.Meters)
    expect(screen.getByText(DISTANCE_UNITS.Meters)).toBeInTheDocument()
  })
})
