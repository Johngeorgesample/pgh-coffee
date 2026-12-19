import { useSyncExternalStore } from 'react'
import { DEFAULT_UNITS, DISTANCE_UNITS_STORAGE_KEY, parseUnits, TUnits } from '@/types/unit-types'

const listeners = new Set<() => void>()

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DISTANCE_UNITS_STORAGE_KEY) onChange()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onStorage)
  }
}

const getSnapshot = (): TUnits => {
  try {
    return parseUnits(window.localStorage.getItem(DISTANCE_UNITS_STORAGE_KEY))
  } catch {
    return DEFAULT_UNITS
  }
}

const getServerSnapshot = (): TUnits => DEFAULT_UNITS

export function setDistanceUnits(newUnit: TUnits) {
  window.localStorage.setItem(DISTANCE_UNITS_STORAGE_KEY, newUnit)
  listeners.forEach(listener => listener())
}

export function useDistanceUnits(): TUnits {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
