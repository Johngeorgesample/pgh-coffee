import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { ReactNode, isValidElement, ReactElement } from 'react'
import { TShop } from '@/types/shop-types'
import { NewsItem } from '@/types/news-types'
import { buildShopSlug } from '@/app/utils/shopSlug'
import { buildContentSlug } from '@/app/utils/slug'
import useCoffeeShopsStore from './coffeeShopsStore'

export type PanelMode = 'explore' | 'search' | 'shop' | 'list' | 'news' | 'events' | 'company' | 'roaster' | 'event' | 'near'

type Filters = Pick<
  ReturnType<typeof useCoffeeShopsStore.getState>,
  'searchValue' | 'areaFilter' | 'activeAmenityFilters'
>

type PanelEntry = {
  mode: PanelMode
  content: ReactNode
  filters?: Filters
}

const NO_FILTERS: Filters = { searchValue: '', areaFilter: null, activeAmenityFilters: [] }

const currentFilters = (): Filters => {
  const { searchValue, areaFilter, activeAmenityFilters } = useCoffeeShopsStore.getState()
  return { searchValue, areaFilter, activeAmenityFilters }
}

/** Shows the entry at `index` again with the filters it was left with, dropping everything after it. */
const returnTo = (history: PanelEntry[], index: number) => {
  const { mode, content, filters } = history[index]
  useCoffeeShopsStore.setState(filters ?? NO_FILTERS)
  return { history: [...history.slice(0, index), { mode, content }], panelMode: mode, panelContent: content }
}

const URL_PARAMS = ['shop', 'company', 'roaster', 'news', 'event', 'events', 'neighborhood', 'near'] as const

function hasProps<K extends string>(
  content: ReactNode,
  key: K,
): content is ReactElement<Record<K, unknown>> {
  return (
    isValidElement(content) &&
    typeof content.props === 'object' &&
    content.props !== null &&
    key in content.props
  )
}

export function getPanelNewsItem(content: ReactNode) {
  return hasProps(content, 'news') ? (content.props.news as Pick<NewsItem, 'id' | 'title'>) : undefined
}

type URLTarget = { type: 'path'; value: string } | { type: 'query'; key: string; value: string }

function getURLParamForEntry(entry: PanelEntry): URLTarget | null {
  const { mode, content } = entry

  switch (mode) {
    case 'shop':
      if (hasProps(content, 'shop')) {
        const shop = content.props.shop as TShop
        if (shop?.properties?.name) {
          return { type: 'path', value: `/shops/${buildShopSlug(shop.properties)}` }
        }
      }
      return null
    case 'company':
      if (hasProps(content, 'slug') && content.props.slug) {
        return { type: 'path', value: `/companies/${content.props.slug as string}` }
      }
      return null
    case 'roaster':
      if (hasProps(content, 'slug') && content.props.slug) {
        return { type: 'path', value: `/roasters/${content.props.slug as string}` }
      }
      return null
    case 'news': {
      const news = getPanelNewsItem(content)
      if (news?.id && news?.title) {
        return { type: 'path', value: `/news/${buildContentSlug({ id: news.id, title: news.title })}` }
      }
      return { type: 'query', key: 'news', value: '' }
    }
    case 'event':
      if (hasProps(content, 'event')) {
        const event = content.props.event as { id: string; title: string }
        if (event?.id) {
          return { type: 'path', value: `/events/${buildContentSlug(event)}` }
        }
      }
      return null
    case 'events':
      return { type: 'query', key: 'events', value: '' }
    case 'near':
      return hasProps(content, 'query') ? { type: 'query', key: 'near', value: content.props.query as string } : null
    default:
      return null
  }
}

const isListAtCurrentURL = (entry: PanelEntry) => {
  const target = getURLParamForEntry(entry)
  const { pathname, search } = window.location
  if (pathname !== '/') return false
  if (!target) return search === ''
  return target.type === 'query' && target.key === 'near' && new URLSearchParams(search).get('near') === target.value
}

// Real Next.js navigation, registered by HomeClient. The store uses it when
// panel history returns to a shop entry (a /shops/[slug] route) so the App
// Router's useParams()/usePathname() stay in sync — replaceState changes the
// address bar but does not notify the router. Query panels live on `/` and read
// window.location directly, so they keep using replaceState below.
let panelNavigate: ((href: string) => void) | null = null

export function setPanelNavigate(fn: ((href: string) => void) | null) {
  panelNavigate = fn
}

function updateURL(param: URLTarget | null) {
  const url = new URL(window.location.href)
  URL_PARAMS.forEach(p => url.searchParams.delete(p))

  if (param?.type === 'path') {
    url.pathname = param.value
  } else if (param?.type === 'query') {
    url.pathname = '/'
    url.searchParams.set(param.key, param.value)
  } else {
    url.pathname = '/'
  }

  // A pathname change must go through the App Router — replaceState updates the
  // address bar but doesn't notify the router, leaving usePathname()/useParams()
  // stale (e.g. backing out of a /shops/[slug] route). Same-pathname query
  // updates stay on replaceState; the query panels read window.location directly.
  if (panelNavigate && url.pathname !== window.location.pathname) {
    panelNavigate(url.pathname + url.search)
  } else {
    window.history.replaceState({}, '', url.toString())
  }
}

interface PanelState {
  panelMode: PanelMode | null
  panelContent: ReactNode | null
  history: PanelEntry[]
  /** 404s render inside the map layout, so app/not-found.tsx hides the map and panel. */
  hidden: boolean
  sheetExpanded: boolean

  // setters
  /** Pushes a new panel onto the stack (default). Use opts.push=false to replace. */
  setPanelContent: (content: ReactNode, mode: PanelMode, opts?: { push?: boolean }) => void

  /** Call before a selection clears the filters, so going back can restore them. */
  rememberFilters: () => void
  /** Remembers the filters, then clears them so the map shows everything around the opened shop. */
  stashFilters: () => void

  // nav
  back: () => void
  /** Leaving a shop by URL: reopens the search, explore, or near panel it was opened from. */
  returnToList: () => void
  reset: (root?: PanelEntry) => void

  /** Clears the navigation history. Pass { keepCurrent: true } to keep the current panel as the only entry. */
  clearHistory: (opts?: { keepCurrent?: boolean }) => void

  setHidden: (hidden: boolean) => void
  setSheetExpanded: (sheetExpanded: boolean) => void
}

const usePanelStore = create<PanelState>()(
  devtools(
    set => ({
      panelMode: 'explore',
      panelContent: null,
      history: [],
      hidden: false,
      sheetExpanded: false,

      setHidden: hidden => set({ hidden }),
      setSheetExpanded: sheetExpanded => set({ sheetExpanded }),

      setPanelContent: (content, mode) =>
        set(state => {
          const next: PanelEntry = { mode, content }

          const history = [...state.history, next]

          return { panelContent: content, panelMode: mode, history }
        }),

      rememberFilters: () =>
        set(({ history }) =>
          history.length ? { history: [...history.slice(0, -1), { ...history[history.length - 1], filters: currentFilters() }] } : {},
        ),

      stashFilters: () => {
        usePanelStore.getState().rememberFilters()
        useCoffeeShopsStore.setState(NO_FILTERS)
      },

      back: () =>
        set(state => {
          if (state.history.length <= 1) {
            useCoffeeShopsStore.setState(NO_FILTERS)
            updateURL(null)
            return { history: [], panelMode: 'explore', panelContent: null }
          }

          const index = state.history.length - 2
          const top = state.history[index]
          const target = getURLParamForEntry(top)

          // Returning to a shop entry: pre-sync currentShop so the route change
          // updateURL triggers is short-circuited by useShopRouteSync instead of
          // refetching (and re-pushing a panel entry).
          if (target?.type === 'path' && hasProps(top.content, 'shop')) {
            useCoffeeShopsStore.getState().setCurrentShop(top.content.props.shop as TShop)
          }

          updateURL(target)

          return returnTo(state.history, index)
        }),

      returnToList: () =>
        set(state => {
          const index = state.history.map(entry => entry.mode !== 'shop').lastIndexOf(true)
          if (state.panelMode !== 'shop' || index < 0 || !isListAtCurrentURL(state.history[index])) return state
          return returnTo(state.history, index)
        }),

      reset: root =>
        set(() => {
          const base = root ?? { mode: 'explore' as PanelMode, content: null }
          return { history: [base], panelMode: base.mode, panelContent: base.content }
        }),

      clearHistory: opts =>
        set(state => {
          if (opts?.keepCurrent && state.panelMode) {
            const current: PanelEntry = { mode: state.panelMode, content: state.panelContent }
            return { history: [current] }
          }
          return { history: [] }
        }),
    }),
    { name: 'PanelStore' },
  ),
)

export default usePanelStore
