import { useEffect, useState } from 'react'

type Result<T> = { url: string; data: T; error: null } | { url: string; data: null; error: Error }

// Keep results local to the caller. Account requests must not share a cache
// keyed only by URL, since the same endpoint serves different users.
export function useJsonResource<T>(url: string | null) {
  const [result, setResult] = useState<Result<T> | null>(null)
  const current = url !== null && result?.url === url ? result : null

  useEffect(() => {
    setResult(null)
    if (!url) return
    const controller = new AbortController()

    async function load(requestUrl: string) {
      try {
        const response = await fetch(requestUrl, { signal: controller.signal })
        if (!response.ok) throw new Error(`GET ${requestUrl}: ${response.status}`)
        const data = (await response.json()) as T
        if (!controller.signal.aborted) setResult({ url: requestUrl, data, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        setResult({ url: requestUrl, data: null, error: error instanceof Error ? error : new Error(String(error)) })
      }
    }

    void load(url)
    return () => controller.abort()
  }, [url])

  const setData = (data: T) => {
    if (url !== null) setResult({ url, data, error: null })
  }

  return { data: current?.data ?? null, error: current?.error ?? null, loading: url !== null && !current, setData }
}
