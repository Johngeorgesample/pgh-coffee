'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useShopRouteSync, useEventRouteSync, useNewsRouteSync, useRoasterRouteSync, useCompanyRouteSync, useNearRouteSync, useVisitsSync, useMediaQuery } from '@/hooks'
import { TShop } from '@/types/shop-types'
import Panel from '@/app/components/Panel'
import ShopSearch from './ShopSearch'
import MapContainerLazy from './MapContainerLazy'
import { ExploreContent } from './ExploreContent'
import useShopsStore from '@/stores/coffeeShopsStore'
import usePanelStore, { setPanelNavigate } from '@/stores/panelStore'
import SearchFAB from './SearchFAB'
import { useURLNeighborhoodSync } from '@/hooks/useURLNeighborhoodSync'

const CONTENT_PARAMS = ['company', 'roaster', 'news', 'event', 'events', 'near']
const DETAIL_PATH_PREFIXES = ['/shops/', '/events/', '/news/', '/roasters/', '/companies/']

export default function HomeClient() {
  const fetchCoffeeShops = useShopsStore(s => s.fetchCoffeeShops)
  const currentShop = useShopsStore(s => s.currentShop)
  const setCurrentShop = useShopsStore(s => s.setCurrentShop)
  const searchValue = useShopsStore(s => s.searchValue)
  const setSearchValue = useShopsStore(s => s.setSearchValue)
  const clearAmenityFilters = useShopsStore(s => s.clearAmenityFilters)
  const panelContent = usePanelStore(s => s.panelContent)
  const clearHistory = usePanelStore(s => s.clearHistory)
  const panelMode = usePanelStore(s => s.panelMode)
  const hidden = usePanelStore(s => s.hidden)
  const setPanelContent = usePanelStore(s => s.setPanelContent)

  const largeViewport = useMediaQuery('(min-width: 1024px)')
  const [presented, setPresented] = useState(true)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const hasContentParam = CONTENT_PARAMS.some(p => searchParams.has(p))
  const onDetailPath = DETAIL_PATH_PREFIXES.some(p => pathname.startsWith(p))

  const removeSearchParam = () => {
    const url = new URL(window.location.href)
    const params = new URLSearchParams(url.search)
    params.delete('shop')
    params.delete('company')
    params.delete('roaster')
    params.delete('news')
    params.delete('event')
    params.delete('events')
    params.delete('near')
    url.search = params.toString()
    // Closing the panel always returns to the bare map, so drop any detail path
    // (/shops/, /events/, /news/).
    if (pathname !== '/') {
      url.pathname = '/'
    }
    router.replace(url.toString())
  }

  const handleClose = () => {
    setSearchValue('')
    clearAmenityFilters()
    setCurrentShop({} as TShop)
    removeSearchParam()
    if (panelMode === 'shop') {
      setPanelContent(<ShopSearch />, 'search')
      clearHistory()
    } else {
      usePanelStore.getState().reset({ mode: 'explore', content: <ExploreContent /> })
      clearHistory()
    }
  }

  useShopRouteSync()
  useCompanyRouteSync()
  useRoasterRouteSync()
  useNewsRouteSync()
  useEventRouteSync()
  useURLNeighborhoodSync()
  useNearRouteSync()
  useVisitsSync()

  useEffect(() => {
    if (!searchValue) return

    setPanelContent(<ShopSearch />, 'search')
  }, [searchValue, currentShop, setPanelContent])

  useEffect(() => {
    fetchCoffeeShops()
  }, [fetchCoffeeShops])

  // Let panelStore drive real route navigation when panel history returns to a
  // shop entry, so the address bar and App Router params stay in sync.
  useEffect(() => {
    setPanelNavigate(href => router.push(href))
    return () => setPanelNavigate(null)
  }, [router])

  useEffect(() => {
    if (!panelContent && panelMode === 'explore' && !hasContentParam && !onDetailPath) {
      setPanelContent(<ExploreContent />, 'explore')
    }
  }, [panelContent, panelMode, hasContentParam, onDetailPath, setPanelContent])

  useEffect(() => {
    if (!largeViewport && currentShop && Object.keys(currentShop).length > 0) {
      setPresented(true)
    }
  }, [currentShop, largeViewport])

  useEffect(() => {
    if (
      !largeViewport &&
      (panelMode === 'company' ||
        panelMode === 'roaster' ||
        panelMode === 'event' ||
        panelMode === 'news' ||
        panelMode === 'events' ||
        panelMode === 'near')
    ) {
      setPresented(true)
    }
  }, [panelMode, largeViewport])

  useEffect(() => {
    if (!largeViewport && !presented && currentShop && Object.keys(currentShop).length > 0) {
      handleClose()
    }
  }, [presented, largeViewport])

  useEffect(() => {
    if (currentShop?.properties?.name && currentShop?.properties?.neighborhood) {
      document.title = `${currentShop.properties.name} | ${currentShop.properties.neighborhood} | pgh.coffee`
    } else {
      document.title = 'PGH Coffee'
    }
  }, [currentShop])

  // A 404 renders inside this layout, so the map and panel step aside for it.
  if (hidden) return null

  const effectivePanelContent =
    panelContent ?? (panelMode === 'explore' && !hasContentParam && !onDetailPath ? <ExploreContent /> : null)

  return (
    <div className="relative w-full h-full">
      {!largeViewport && !presented && <SearchFAB handleClick={() => setPresented(true)} />}
      <MapContainerLazy
        currentShopCoordinates={[currentShop?.geometry?.coordinates[0], currentShop?.geometry?.coordinates[1]]}
        sheetPresented={presented}
      />
      <Panel shop={currentShop} presented={presented} onPresentedChange={setPresented}>
        {effectivePanelContent}
      </Panel>
    </div>
  )
}
