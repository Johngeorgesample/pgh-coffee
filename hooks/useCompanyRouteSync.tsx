import { useEffect } from 'react'
import { useParams, usePathname } from 'next/navigation'
import usePanelStore from '@/stores/panelStore'
import useShopsStore from '@/stores/coffeeShopsStore'
import { Company } from '@/app/components/Company'
import { clearOwnPanel } from './clearOwnPanel'

/**
 * Syncs the panel from the company route: `/companies/{slug}` opens a single
 * company. The `slug` param is shared by every `[slug]` route, so the
 * `/companies/` pathname guard keeps this from firing on shop/event/news/roaster
 * pages.
 */
export const useCompanyRouteSync = () => {
  const { slug } = useParams<{ slug?: string }>()
  const pathname = usePathname()
  const setPanelContent = usePanelStore(s => s.setPanelContent)

  const onCompanyRoute = pathname.startsWith('/companies/')

  useEffect(() => {
    if (!onCompanyRoute || !slug) {
      clearOwnPanel('company')
      return
    }

    setPanelContent(<Company slug={slug} />, 'company')
    useShopsStore.getState().setSearchValue('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, onCompanyRoute])
}
