import { DbShop, RoasterRef } from './shop-types'

export type TagKey =
  | 'opening'
  | 'closure'
  | 'temporary closure'
  | 'coming soon'
  | 'moving'
  | 'event'
  | 'seasonal'
  | 'menu'
  | 'offering'

export type NewsItem = {
  id?: string
  title: string
  description?: string | null
  url?: string | null
  image_url?: string | null
  tags?: string[] | null
  post_date?: string | null
  event_date?: string | null
  start_time?: string | null
  end_time?: string | null
  shop_id?: string
  shop?: DbShop
  roaster_id?: string | null
  roaster?: RoasterRef | null
}

export const TAG_LABELS: Record<TagKey, string> = {
  opening: 'New Shop',
  closure: 'Closing',
  'temporary closure': 'Temporary Closure',
  'coming soon': 'Coming Soon',
  moving: 'Moving',
  event: 'Event',
  seasonal: 'Seasonal',
  menu: 'Menu Update',
  offering: 'Offering',
}

export const getTagLabel = (tag?: string) => {
  if (!tag) return 'News'
  return TAG_LABELS[tag as TagKey] ?? tag.toUpperCase()
}
