import { useEffect, useState } from 'react'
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

function useSearchEntities() {
  const [entities, setEntities] = useState<TSearchEntities | null>(null)

  useEffect(() => {
    fetch('/api/search-entities')
      .then(res => (res.ok ? res.json() : EMPTY))
      .then(setEntities)
      .catch(() => setEntities(EMPTY))
  }, [])

  return entities
}

export function matchEntities(entities: TSearchEntity[], searchValue: string) {
  return entities.filter(entity => doesShopMatchFilter(entity.name, '', searchValue))
}

export function useMatchedEntities(searchValue: string) {
  const entities = useSearchEntities()
  const { roasters, companies } = entities ?? EMPTY
  return {
    roasters: matchEntities(roasters, searchValue),
    companies: matchEntities(companies, searchValue),
    loaded: entities !== null,
  }
}
