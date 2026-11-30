import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useSearchTracking, SEARCH_LOG_DEBOUNCE_MS, normalizeLoggedQuery } from '@/hooks/useSearchTracking'

const mockTrack = vi.fn()
vi.mock('@/hooks/useAnalytics', () => ({
  useAnalytics: () => mockTrack,
}))

describe('normalizeLoggedQuery', () => {
  it('trims, lowercases, collapses whitespace, and caps length', () => {
    expect(normalizeLoggedQuery('  De   Fer  ')).toBe('de fer')
    expect(normalizeLoggedQuery('a'.repeat(150))).toHaveLength(100)
  })
})

describe('useSearchTracking', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockTrack.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('logs the final query after the user pauses typing', () => {
    const { rerender } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: 'co', shopCount: 40, entityCount: 5, disabled: false },
    })

    vi.advanceTimersByTime(300)
    rerender({ searchValue: 'cofee', shopCount: 0, entityCount: 0, disabled: false })
    expect(mockTrack).not.toHaveBeenCalled()

    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    expect(mockTrack).toHaveBeenCalledTimes(1)
    expect(mockTrack).toHaveBeenCalledWith('SearchPerformed', {
      props: { query: 'cofee', shopCount: 0, entityCount: 0, hasResults: false },
    })
  })

  it('flushes a pending search when cleared immediately on result click without double-logging on unmount', () => {
    const { rerender, unmount } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: 'KLVN', shopCount: 0, entityCount: 1, disabled: false },
    })

    vi.advanceTimersByTime(200)
    rerender({ searchValue: '', shopCount: 174, entityCount: 0, disabled: false })
    unmount()

    expect(mockTrack).toHaveBeenCalledTimes(1)
    expect(mockTrack).toHaveBeenCalledWith('SearchPerformed', {
      props: { query: 'klvn', shopCount: 0, entityCount: 1, hasResults: true },
    })
  })

  it('flushes a pending search on unmount when leaving the panel before debounce elapses', () => {
    const { unmount } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: '15206', shopCount: 0, entityCount: 0, disabled: false },
    })

    vi.advanceTimersByTime(200)
    unmount()

    expect(mockTrack).toHaveBeenCalledTimes(1)
    expect(mockTrack).toHaveBeenCalledWith('SearchPerformed', {
      props: { query: '15206', shopCount: 0, entityCount: 0, hasResults: false },
    })
  })

  it('does not log single-character queries or trailing-character backspaces', () => {
    const { rerender } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: 'mount lebanon', shopCount: 0, entityCount: 0, disabled: false },
    })

    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    expect(mockTrack).toHaveBeenCalledTimes(1)

    // Backspace down through single char to empty
    rerender({ searchValue: 'mo', shopCount: 3, entityCount: 0, disabled: false })
    vi.advanceTimersByTime(100)
    rerender({ searchValue: 'm', shopCount: 15, entityCount: 0, disabled: false })
    vi.advanceTimersByTime(100)
    rerender({ searchValue: '', shopCount: 174, entityCount: 0, disabled: false })
    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)

    expect(mockTrack).toHaveBeenCalledTimes(1)
  })

  it('deduplicates equivalent normalized queries until the search is cleared', () => {
    const { rerender } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: 'Commonplace', shopCount: 7, entityCount: 2, disabled: false },
    })

    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    rerender({ searchValue: 'commonplace ', shopCount: 7, entityCount: 2, disabled: false })
    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    expect(mockTrack).toHaveBeenCalledTimes(1)

    // Clearing and searching again logs a second search
    rerender({ searchValue: '', shopCount: 174, entityCount: 0, disabled: false })
    rerender({ searchValue: 'commonplace', shopCount: 7, entityCount: 2, disabled: false })
    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    expect(mockTrack).toHaveBeenCalledTimes(2)
  })

  it('drops an abandoned edit when the user backspaces to the last logged query', () => {
    const { rerender } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: 'commonplace', shopCount: 7, entityCount: 2, disabled: false },
    })

    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    rerender({ searchValue: 'commonplacex', shopCount: 0, entityCount: 0, disabled: false })
    vi.advanceTimersByTime(100)
    rerender({ searchValue: 'commonplace', shopCount: 7, entityCount: 2, disabled: false })
    rerender({ searchValue: '', shopCount: 174, entityCount: 0, disabled: false })

    expect(mockTrack).toHaveBeenCalledTimes(1)
    expect(mockTrack).toHaveBeenCalledWith('SearchPerformed', {
      props: { query: 'commonplace', shopCount: 7, entityCount: 2, hasResults: true },
    })
  })

  it('skips logging while disabled (e.g. URL neighborhood filter or shops still loading)', () => {
    const { rerender, unmount } = renderHook(props => useSearchTracking(props), {
      initialProps: { searchValue: 'Bloomfield', shopCount: 4, entityCount: 0, disabled: true },
    })

    vi.advanceTimersByTime(SEARCH_LOG_DEBOUNCE_MS)
    expect(mockTrack).not.toHaveBeenCalled()

    // Clearing a disabled filter does not flush it either
    rerender({ searchValue: '', shopCount: 174, entityCount: 0, disabled: false })
    unmount()
    expect(mockTrack).not.toHaveBeenCalled()
  })
})
