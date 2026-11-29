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

export const TAG_STYLES: Record<TagKey, { badge: string; text: string }> = {
  opening: {
    badge: 'bg-green-50 text-green-600 border-green-100',
    text: 'text-green-600',
  },
  closure: {
    badge: 'bg-red-50 text-red-600 border-red-100',
    text: 'text-red-600',
  },
  'temporary closure': {
    badge: 'bg-amber-50 text-amber-600 border-amber-100',
    text: 'text-amber-600',
  },
  'coming soon': {
    badge: 'bg-blue-50 text-blue-600 border-blue-100',
    text: 'text-blue-600',
  },
  moving: {
    badge: 'bg-sky-50 text-sky-600 border-sky-100',
    text: 'text-sky-600',
  },
  event: {
    badge: 'bg-amber-50 text-amber-600 border-amber-100',
    text: 'text-amber-600',
  },
  seasonal: {
    badge: 'bg-orange-50 text-orange-600 border-orange-100',
    text: 'text-orange-600',
  },
  menu: {
    badge: 'bg-teal-50 text-teal-600 border-teal-100',
    text: 'text-teal-600',
  },
  offering: {
    badge: 'bg-purple-50 text-purple-600 border-purple-100',
    text: 'text-purple-600',
  },
}

export const DEFAULT_TAG_STYLE = {
  badge: 'bg-stone-50 text-stone-600 border-stone-100',
  text: 'text-stone-600',
}

export const getTagStyle = (tag?: string) => {
  if (!tag) return DEFAULT_TAG_STYLE
  return TAG_STYLES[tag as TagKey] ?? DEFAULT_TAG_STYLE
}

export const getTagLabel = (tag?: string) => {
  if (!tag) return 'News'
  return TAG_LABELS[tag as TagKey] ?? tag.toUpperCase()
}
