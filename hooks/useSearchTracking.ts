import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useAnalytics } from '@/hooks/useAnalytics'

export const SEARCH_LOG_DEBOUNCE_MS = 800
const MIN_QUERY_LENGTH = 2
const MAX_QUERY_LENGTH = 100

type PendingSearch = {
  query: string
  shopCount: number
  entityCount: number
}

export const normalizeLoggedQuery = (raw: string) =>
  raw.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, MAX_QUERY_LENGTH)

/**
 * Logs typed searches to analytics (Plausible + Grafana Faro) once the user
 * pauses typing or leaves an active search (e.g. clicking a shop, roaster,
 * company, or "Shops near"). Skips programmatic area filters (?neighborhood=...)
 * and single-character prefixes so logs reflect real search intent.
 */
export function useSearchTracking({
  searchValue,
  shopCount,
  entityCount,
  disabled = false,
}: {
  searchValue: string
  shopCount: number
  entityCount: number
  disabled?: boolean
}) {
  const track = useAnalytics()
  const trackRef = useRef(track)
  useLayoutEffect(() => {
    trackRef.current = track
  }, [track])

  const pendingRef = useRef<PendingSearch | null>(null)
  const lastLoggedRef = useRef<string | null>(null)

  const flush = useCallback(() => {
    const pending = pendingRef.current
    pendingRef.current = null
    if (!pending || pending.query === lastLoggedRef.current) return
    lastLoggedRef.current = pending.query
    trackRef.current('SearchPerformed', {
      props: {
        query: pending.query,
        shopCount: pending.shopCount,
        entityCount: pending.entityCount,
        hasResults: pending.shopCount + pending.entityCount > 0,
      },
    })
  }, [])

  useEffect(() => {
    if (disabled) {
      pendingRef.current = null
      return
    }

    const query = normalizeLoggedQuery(searchValue)

    if (!query) {
      flush()
      lastLoggedRef.current = null
      return
    }

    if (query.length < MIN_QUERY_LENGTH) {
      pendingRef.current = null
      return
    }

    if (query === lastLoggedRef.current) {
      pendingRef.current = null
      return
    }

    pendingRef.current = { query, shopCount, entityCount }
    const timer = setTimeout(flush, SEARCH_LOG_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchValue, shopCount, entityCount, disabled, flush])

  useEffect(() => flush, [flush])
}
