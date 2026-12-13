import { useSyncExternalStore } from 'react'

// The origin cannot change without navigating to a new document.
const subscribe = () => () => {}
const getSnapshot = () => window.location.origin
const getServerSnapshot = () => null

export function useBrowserOrigin() {
  return useSyncExternalStore<string | null>(subscribe, getSnapshot, getServerSnapshot)
}
