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
