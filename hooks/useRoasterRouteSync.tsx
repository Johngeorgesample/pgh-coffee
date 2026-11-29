import { useEffect } from 'react'
import { useParams, usePathname } from 'next/navigation'
import usePanelStore from '@/stores/panelStore'
import useShopsStore from '@/stores/coffeeShopsStore'
import { RoasterDetails } from '@/app/components/RoasterDetails'
import { clearOwnPanel } from './clearOwnPanel'

/**
 * Syncs the panel from the roaster route: `/roasters/{slug}` opens a single
 * roaster. The `slug` param is shared by every `[slug]` route, so the
 * `/roasters/` pathname guard keeps this from firing on shop/event/news pages.
 */
export const useRoasterRouteSync = () => {
  const { slug } = useParams<{ slug?: string }>()
  const pathname = usePathname()
  const setPanelContent = usePanelStore(s => s.setPanelContent)

  const onRoasterRoute = pathname.startsWith('/roasters/')

  useEffect(() => {
    if (!onRoasterRoute || !slug) {
      clearOwnPanel('roaster')
      return
    }

    setPanelContent(<RoasterDetails slug={slug} />, 'roaster')
    useShopsStore.getState().setSearchValue('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, onRoasterRoute])
}
