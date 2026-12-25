import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { createElement } from 'react'
import usePanelStore, { setPanelNavigate } from '@/stores/panelStore'
import useShopsStore from '@/stores/coffeeShopsStore'
import { buildContentSlug } from '@/app/utils/slug'

const navigate = vi.fn()
let replaceState: ReturnType<typeof vi.spyOn>

function setPathname(pathname: string) {
  Object.defineProperty(window, 'location', {
    value: new URL(`https://pgh.coffee${pathname}`),
    writable: true,
    configurable: true,
  })
}

// Panel entries are keyed off their React element props (see getURLParamForEntry).
const companyEntry = createElement('div', { slug: 'acme' })
const newsItem = { id: 'a1b2c3d4-0000-0000-0000-000000000000', title: 'Commonplace adds a new roast' }
const newsEntry = createElement('div', { news: newsItem })
const shopEntry = createElement('div', {
  shop: { properties: { name: 'KLVN', neighborhood: 'Larimer', uuid: 'e3bd219a-c907-4b6c-9a78-d4c177bc7e1a' } },
})

describe('panelStore back() URL sync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setPanelNavigate(navigate)
    replaceState = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {})
    usePanelStore.getState().reset()
  })

  afterEach(() => {
    setPanelNavigate(null)
    replaceState.mockRestore()
  })

  test('backing out of a /shops/[slug] route goes through the router, not replaceState', () => {
    setPathname('/shops/klvn-larimer-e3bd219a')
    const { setPanelContent, back } = usePanelStore.getState()
    setPanelContent(companyEntry, 'company')
    setPanelContent(shopEntry, 'shop')

    back() // -> company entry; pathname changes /shops/... -> /companies/acme

    expect(navigate).toHaveBeenCalledWith('/companies/acme')
    expect(replaceState).not.toHaveBeenCalled()
  })

  test('backing out to a news entry restores its /news/[slug] URL', () => {
    setPathname('/')
    const { setPanelContent, back } = usePanelStore.getState()
    setPanelContent(newsEntry, 'news')
    setPanelContent(shopEntry, 'shop')

    back() // -> news entry

    expect(navigate).toHaveBeenCalledWith(`/news/${buildContentSlug(newsItem)}`)
  })

  test('backing out to a news entry with no title falls back to the ?news query, not a malformed slug', () => {
    setPathname('/')
    const { setPanelContent, back } = usePanelStore.getState()
    setPanelContent(createElement('div', { news: { id: newsItem.id, title: '' } }), 'news')
    setPanelContent(shopEntry, 'shop')

    back() // -> news entry

    expect(replaceState).toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  test('a same-pathname query change stays on replaceState (no router navigation)', () => {
    setPathname('/')
    const { setPanelContent, back } = usePanelStore.getState()
    // The events list lives on `/` as a query panel (?events), so backing to it
    // is a same-pathname change that should use replaceState, not the router.
    setPanelContent(createElement('div', {}), 'events')
    setPanelContent(shopEntry, 'shop')

    back() // -> events entry; pathname stays /

    expect(replaceState).toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('panelStore filters', () => {
  const listEntry = createElement('div', {})
  const filters = () => {
    const { searchValue, areaFilter, activeAmenityFilters } = useShopsStore.getState()
    return { searchValue, areaFilter, activeAmenityFilters }
  }
  const lawrenceville = { searchValue: 'Lawrenceville', areaFilter: 'Lawrenceville', activeAmenityFilters: ['patio_seating'] }
  const none = { searchValue: '', areaFilter: null, activeAmenityFilters: [] }

  const openShopFromSearch = () => {
    const { reset, setPanelContent, stashFilters } = usePanelStore.getState()
    reset({ mode: 'explore', content: listEntry })
    setPanelContent(listEntry, 'search')
    useShopsStore.setState(lawrenceville)
    stashFilters()
    setPanelContent(shopEntry, 'shop')
  }

  beforeEach(() => {
    setPathname('/shops/klvn-larimer-e3bd219a')
    setPanelNavigate(navigate)
    openShopFromSearch()
  })

  afterEach(() => setPanelNavigate(null))

  test('backing out of a shop restores the search it was opened from', () => {
    usePanelStore.getState().back()
    expect(usePanelStore.getState().panelMode).toBe('search')
    expect(filters()).toEqual(lawrenceville)
  })

  test('backing out of the restored search clears it', () => {
    usePanelStore.getState().back()
    usePanelStore.getState().back()
    expect(usePanelStore.getState().panelMode).toBe('explore')
    expect(filters()).toEqual(none)
  })

  test('leaving through several shops still returns to the search', () => {
    usePanelStore.getState().stashFilters()
    usePanelStore.getState().setPanelContent(shopEntry, 'shop')
    setPathname('/')
    usePanelStore.getState().returnToList()
    expect(usePanelStore.getState().panelMode).toBe('search')
    expect(filters()).toEqual(lawrenceville)
  })

  test('back, forward, back restores the search both times', () => {
    const { returnToList, stashFilters, setPanelContent } = usePanelStore.getState()
    setPathname('/')
    returnToList()
    stashFilters()
    expect(filters()).toEqual(none)
    setPanelContent(shopEntry, 'shop')
    returnToList()
    expect(filters()).toEqual(lawrenceville)
  })

  test.each([
    ['/?near=15201', 'near'],
    ['/?near=downtown', 'shop'],
    ['/', 'shop'],
  ])('leaving a shop opened from ?near=15201 to %s shows %s', (path, mode) => {
    const { reset, stashFilters, setPanelContent, returnToList } = usePanelStore.getState()
    reset({ mode: 'near', content: createElement('div', { query: '15201' }) })
    stashFilters()
    setPanelContent(shopEntry, 'shop')
    setPathname(path)
    returnToList()
    expect(usePanelStore.getState().panelMode).toBe(mode)
  })

  test('a filter removed after returning does not come back later', () => {
    const { back, setPanelContent } = usePanelStore.getState()
    back()
    useShopsStore.setState(none)
    setPanelContent(newsEntry, 'news')
    back()
    expect(filters()).toEqual(none)
  })
})
