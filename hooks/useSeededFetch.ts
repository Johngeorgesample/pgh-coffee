import { useJsonResource } from './useJsonResource'

const seeds = new Map<string, unknown>()

export const seedPanel = (key: string, data: unknown) => {
  seeds.set(key, data)
}

export function useSeededFetch<T>(seedKey: string, url: string) {
  const seeded = seeds.get(seedKey) as T | undefined
  const { data, loading } = useJsonResource<T>(seeded == null ? url : null)
  return { data: seeded ?? data, loading }
}
