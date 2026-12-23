import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { TShop } from '@/types/shop-types'
import { EventCardData } from '@/app/components/EventCard'
import { NewsItem } from '@/types/news-types'

interface ExploreState {
  featuredShop: TShop | null
  featuredShopError: string | null
  featuredShopLoading: boolean
  fetchFeaturedShop: () => Promise<void>

  events: EventCardData[] | null
  eventsError: string | null
  eventsLoading: boolean
  fetchEvents: () => Promise<void>

  news: NewsItem[] | null
  newsError: string | null
  newsLoading: boolean
  fetchNews: () => Promise<void>
}

let featuredShopRequest: Promise<void> | null = null
let eventsRequest: Promise<void> | null = null
let newsRequest: Promise<void> | null = null

const useExploreStore = create<ExploreState>()(
  devtools(
    (set, get) => ({
      featuredShop: null,
      featuredShopError: null,
      featuredShopLoading: true,

      fetchFeaturedShop: () => {
        const { featuredShop, featuredShopError } = get()
        if (featuredShop !== null || featuredShopError !== null) {
          return Promise.resolve()
        }
        featuredShopRequest ??= (async () => {
          try {
            const res = await fetch('/api/featured-shop', { cache: 'no-store' })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const data: TShop = await res.json()
            set({ featuredShop: data, featuredShopLoading: false })
          } catch (e: any) {
            set({ featuredShopError: e?.message ?? 'Failed to load featured shop', featuredShopLoading: false })
          } finally {
            featuredShopRequest = null
          }
        })()
        return featuredShopRequest
      },

      events: null,
      eventsError: null,
      eventsLoading: true,

      fetchEvents: () => {
        const { events, eventsError } = get()
        if (events !== null || eventsError !== null) {
          return Promise.resolve()
        }
        eventsRequest ??= (async () => {
          try {
            const res = await fetch('/api/events?upcoming=true&limit=2', { cache: 'no-store' })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const data = await res.json()
            set({ events: data, eventsLoading: false })
          } catch (e: any) {
            set({ eventsError: e?.message ?? 'Failed to load events', eventsLoading: false })
          } finally {
            eventsRequest = null
          }
        })()
        return eventsRequest
      },

      news: null,
      newsError: null,
      newsLoading: true,

      fetchNews: () => {
        const { news, newsError } = get()
        if (news !== null || newsError !== null) {
          return Promise.resolve()
        }
        newsRequest ??= (async () => {
          try {
            const res = await fetch('/api/updates?limit=2', { cache: 'no-store' })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const data = await res.json()
            set({ news: data ?? [], newsLoading: false })
          } catch (e: any) {
            set({ newsError: e?.message ?? 'Failed to load news', newsLoading: false })
          } finally {
            newsRequest = null
          }
        })()
        return newsRequest
      },
    }),
    { name: 'ExploreStore' },
  ),
)

export default useExploreStore
