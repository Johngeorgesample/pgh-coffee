import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Events } from '@/app/components/Events'
import { News } from '@/app/components/News'

vi.mock('@/app/components/EventCard', () => ({ EventCard: () => null }))
vi.mock('@/app/components/NewsCard', () => ({ NewsCard: () => null }))

afterEach(() => vi.unstubAllGlobals())

it.each([
  { Feed: Events, name: 'events' },
  { Feed: News, name: 'news' },
])('reports a failed $name request without decoding the error response', async ({ Feed, name }) => {
  const json = vi.fn().mockResolvedValue({ error: 'Service unavailable' })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503, json }))

  render(<Feed />)

  expect(await screen.findByRole('alert')).toHaveTextContent(`Couldn’t load ${name}`)
  expect(json).not.toHaveBeenCalled()
})

it('requests events with no-store cache mode and aborts feed requests on unmount', () => {
  const fetchMock = vi.fn<typeof fetch>().mockReturnValue(new Promise(() => {}))
  vi.stubGlobal('fetch', fetchMock)

  const eventsView = render(<Events />)
  expect(fetchMock).toHaveBeenCalledWith('/api/events', expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }))
  const eventsSignal = fetchMock.mock.calls[0][1]?.signal
  eventsView.unmount()
  expect(eventsSignal?.aborted).toBe(true)

  const newsView = render(<News />)
  expect(fetchMock).toHaveBeenCalledWith('/api/updates', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  const newsSignal = fetchMock.mock.calls[1][1]?.signal
  newsView.unmount()
  expect(newsSignal?.aborted).toBe(true)
})
