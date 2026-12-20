import { useEffect } from 'react'
import useShopsStore from '@/stores/coffeeShopsStore'
import usePanelStore from '@/stores/panelStore'
import ShopSearch from '@/app/components/ShopSearch'

export const useSearchPanelSync = () => {
  const searchValue = useShopsStore(s => s.searchValue)
  const currentShop = useShopsStore(s => s.currentShop)

  useEffect(() => {
    if (!searchValue || usePanelStore.getState().panelMode === 'search') return
    usePanelStore.getState().setPanelContent(<ShopSearch />, 'search')
  }, [searchValue, currentShop])
}
