import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useJsonResource } from '@/hooks/useJsonResource'

afterEach(() => vi.unstubAllGlobals())

it('aborts a superseded request and ignores its late response', async () => {
  let resolveFirst!: (response: Response) => void
  const fetchMock = vi.fn<typeof fetch>()
    .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve }))
    .mockResolvedValueOnce(Response.json(['current']))
  vi.stubGlobal('fetch', fetchMock)

  const { result, rerender, unmount } = renderHook(({ url }) => useJsonResource<string[]>(url), {
    initialProps: { url: '/first' },
  })
  const firstSignal = fetchMock.mock.calls[0][1]?.signal

  rerender({ url: '/second' })
  expect(firstSignal?.aborted).toBe(true)
  expect(result.current.loading).toBe(true)
  await waitFor(() => expect(result.current.data).toEqual(['current']))

  await act(async () => { resolveFirst(Response.json(['stale'])) })
  expect(result.current.data).toEqual(['current'])
  unmount()
  expect(fetchMock.mock.calls[1][1]?.signal?.aborted).toBe(true)
})

it('forwards cache options without re-fetching on equal inline option objects', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json(['events']))
  vi.stubGlobal('fetch', fetchMock)

  const { result, rerender } = renderHook(() => useJsonResource<string[]>('/api/events', { cache: 'no-store' }))
  await waitFor(() => expect(result.current.data).toEqual(['events']))

  rerender()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock).toHaveBeenCalledWith('/api/events', expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }))
})

it('aborts and refetches when key changes for the same URL and ignores stale setData calls', async () => {
  const fetchMock = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(['user-1']))
    .mockResolvedValueOnce(Response.json(['user-2']))
  vi.stubGlobal('fetch', fetchMock)

  const { result, rerender } = renderHook(({ key }) => useJsonResource<string[]>('/api/favorites', { key }), {
    initialProps: { key: 'u1' },
  })
  await waitFor(() => expect(result.current.data).toEqual(['user-1']))
  const staleSetData = result.current.setData

  rerender({ key: 'u2' })
  expect(result.current.loading).toBe(true)
  expect(result.current.data).toBeNull()
  await waitFor(() => expect(result.current.data).toEqual(['user-2']))

  act(() => { staleSetData(['from-u1']) })
  expect(result.current.data).toEqual(['user-2'])
})
