import { useJsonResource } from './useJsonResource'
import { doesShopMatchFilter } from '@/app/utils/utils'

export interface TSearchEntity {
  name: string
  slug: string
}

export interface TSearchEntities {
  roasters: TSearchEntity[]
  companies: TSearchEntity[]
}

const EMPTY: TSearchEntities = { roasters: [], companies: [] }

export function matchEntities(entities: TSearchEntity[], searchValue: string) {
  return entities.filter(entity => doesShopMatchFilter(entity.name, '', searchValue))
}

export function useMatchedEntities(searchValue: string) {
  const { data, loading } = useJsonResource<TSearchEntities>('/api/search-entities')
  const { roasters, companies } = data ?? EMPTY
  return {
    roasters: matchEntities(roasters, searchValue),
    companies: matchEntities(companies, searchValue),
    loaded: !loading,
  }
}
