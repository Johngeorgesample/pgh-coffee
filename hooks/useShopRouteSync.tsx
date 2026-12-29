import { useEffect, useRef } from 'react'
import { useParams, usePathname } from 'next/navigation'
import useShopsStore from '@/stores/coffeeShopsStore'
import usePanelStore from '@/stores/panelStore'
import ShopDetails from '@/app/components/ShopDetails'
import { ExploreContent } from '@/app/components/ExploreContent'
import { TShop } from '@/types/shop-types'
import { buildShopSlug } from '@/app/utils/shopSlug'

export const useShopRouteSync = () => {
  const { slug } = useParams<{ slug?: string }>()
  const pathname = usePathname()

  // `slug` is shared by every [slug] route (shops, events, news), so only act
  // when we're actually on a shop page.
  const onShopRoute = pathname.startsWith('/shops/')
  const onAnotherDetailRoute = !onShopRoute && !!slug
  const wasOnShopRoute = useRef(false)

  // Store actions are read via getState() rather than closed over so the effect
  // depends only on the route values — no exhaustive-deps suppression.
  useEffect(() => {
    const { currentShop, setCurrentShop } = useShopsStore.getState()
    const leftShopRoute = wasOnShopRoute.current && !onShopRoute
    wasOnShopRoute.current = onShopRoute

    // Leaving a shop route: always drop the selected shop (so the map marker
    // de-highlights) when one is set, but only reset the panel to explore when a
    // shop panel is actually showing, so we don't clobber a company/roaster/news
    // panel that lives on the bare `/` route.
    const clearSelectedShop = () => {
      if (useShopsStore.getState().currentShop?.properties?.uuid) {
        setCurrentShop({} as TShop)
      }
    }

    const clearShopPanel = () => {
      clearSelectedShop()
      if (usePanelStore.getState().panelMode === 'shop') {
        usePanelStore.getState().reset({ mode: 'explore', content: <ExploreContent /> })
      }
    }

    if (onAnotherDetailRoute) {
      clearSelectedShop()
      return
    }

    if (!slug) {
      if (leftShopRoute) usePanelStore.getState().returnToList()
      clearShopPanel()
      return
    }

    // Skip the fetch when the shop was already selected from the map before the
    // route caught up.
    if (currentShop?.properties && buildShopSlug(currentShop.properties) === slug) {
      return
    }

    usePanelStore.getState().stashFilters()

    const controller = new AbortController()
    fetch(`/api/shops/by-slug/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) {
          // Surface the actual status so a 500 logs as an outage, not a 404.
          const message = await res.json().then(body => body?.message).catch(() => null)
          throw new Error(`Shop fetch failed (${res.status})${message ? `: ${message}` : ''}`)
        }
        return res.json()
      })
      .then(data => {
        useShopsStore.getState().setCurrentShop(data)
        usePanelStore.getState().setPanelContent(<ShopDetails shop={data} />, 'shop')
      })
      .catch(err => {
        if (err.name === 'AbortError') return
        // Unresolvable slug or fetch failure: drop any stale shop details
        // instead of leaving the previous shop's panel visible.
        console.error(err)
        clearShopPanel()
      })

    return () => controller.abort()
  }, [slug, onShopRoute, onAnotherDetailRoute])
}
