import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useEventRouteSync } from '@/hooks/useEventRouteSync'
import { EventDetails } from '@/app/components/EventDetails'
import { Events } from '@/app/components/Events'

const h = vi.hoisted(() => ({
  slug: undefined as string | undefined,
  pathname: '/' as string,
  searchParams: new URLSearchParams(),
  setPanelContent: vi.fn(),
  clearOwnPanel: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useParams: () => ({ slug: h.slug }),
  usePathname: () => h.pathname,
  useSearchParams: () => h.searchParams,
}))
vi.mock('@/stores/panelStore', () => ({
  __esModule: true,
  default: (selector: (s: { setPanelContent: typeof h.setPanelContent }) => unknown) =>
    selector({ setPanelContent: h.setPanelContent }),
}))
vi.mock('@/hooks/clearOwnPanel', () => ({
  clearOwnPanel: (...args: string[]) => h.clearOwnPanel(...args),
}))
vi.mock('@/app/components/EventDetails', () => ({ EventDetails: () => null }))
vi.mock('@/app/components/Events', () => ({ Events: () => null }))

describe('useEventRouteSync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.slug = undefined
    h.pathname = '/'
    h.searchParams = new URLSearchParams()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('fetches an event by slug and aborts superseded requests on navigation', async () => {
    let resolveFirst!: (res: Response) => void
    const fetchMock = vi.fn<typeof fetch>()
      .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve }))
      .mockResolvedValueOnce(Response.json({ id: '2', title: 'Current Event' }))
    vi.stubGlobal('fetch', fetchMock)

    h.slug = 'first-event'
    h.pathname = '/events/first-event'
    const { rerender } = renderHook(() => useEventRouteSync())
    const firstSignal = fetchMock.mock.calls[0][1]?.signal

    h.slug = 'second-event'
    h.pathname = '/events/second-event'
    rerender()

    expect(firstSignal?.aborted).toBe(true)
    await waitFor(() => {
      const [content, mode] = h.setPanelContent.mock.calls.at(-1)!
      expect(content.type).toBe(EventDetails)
      expect(content.props.event).toEqual({ id: '2', title: 'Current Event' })
      expect(mode).toBe('event')
    })

    await act(async () => {
      resolveFirst(Response.json({ id: '1', title: 'Stale Event' }))
    })
    expect(h.setPanelContent).toHaveBeenCalledTimes(1)
  })

  test('opens the events list when the events query param is present and clears otherwise', () => {
    vi.stubGlobal('fetch', vi.fn())
    h.searchParams = new URLSearchParams('events=1')

    const { rerender } = renderHook(() => useEventRouteSync())
    expect(h.setPanelContent.mock.calls[0][0].type).toBe(Events)
    expect(h.setPanelContent.mock.calls[0][1]).toBe('events')

    h.searchParams = new URLSearchParams()
    rerender()
    expect(h.clearOwnPanel).toHaveBeenCalledWith('event', 'events')
  })
})
