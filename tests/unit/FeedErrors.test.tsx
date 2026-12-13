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
