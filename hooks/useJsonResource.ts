import { useCallback, useEffect, useRef, useState } from 'react'

type Result<T> = { key: string; data: T; error: null } | { key: string; data: null; error: Error }

type Options = {
  cache?: RequestCache
  key?: string
}

// Keep results local to the caller. Account requests must not share a cache
// keyed only by URL, since the same endpoint serves different users.
export function useJsonResource<T>(url: string | null, options?: Options) {
  const cache = options?.cache
  const resourceKey = url === null ? null : options?.key !== undefined ? `${url}\0${options.key}` : url
  const [result, setResult] = useState<Result<T> | null>(null)
  const current = resourceKey !== null && result?.key === resourceKey ? result : null
  const activeKeyRef = useRef<string | null>(resourceKey)

  useEffect(() => {
    activeKeyRef.current = resourceKey
    setResult(null)
    if (!url || !resourceKey) {
      return () => {
        activeKeyRef.current = null
      }
    }
    const controller = new AbortController()
    const requestInit: RequestInit = cache ? { signal: controller.signal, cache } : { signal: controller.signal }

    async function load(requestUrl: string, key: string) {
      try {
        const response = await fetch(requestUrl, requestInit)
        if (!response.ok) throw new Error(`GET ${requestUrl}: ${response.status}`)
        const data = (await response.json()) as T
        if (!controller.signal.aborted) setResult({ key, data, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        setResult({ key, data: null, error: error instanceof Error ? error : new Error(String(error)) })
      }
    }

    void load(url, resourceKey)
    return () => {
      activeKeyRef.current = null
      controller.abort()
    }
  }, [url, resourceKey, cache])

  const setData = useCallback(
    (updater: T | ((prev: T | null) => T)) => {
      if (resourceKey === null || activeKeyRef.current !== resourceKey) return
      setResult(prev => {
        const prevData = prev?.key === resourceKey ? prev.data : null
        const next = typeof updater === 'function' ? (updater as (prev: T | null) => T)(prevData) : updater
        return { key: resourceKey, data: next, error: null }
      })
    },
    [resourceKey],
  )

  return { data: current?.data ?? null, error: current?.error ?? null, loading: resourceKey !== null && !current, setData }
}
