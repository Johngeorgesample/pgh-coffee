import { storageJSON } from '@/app/utils/storage'

export const VISITED_KEY = 'advent:visited'

export const readVisited = () => {
  const visited = storageJSON<unknown>(VISITED_KEY, [])
  return Array.isArray(visited) ? (visited as number[]) : []
}
