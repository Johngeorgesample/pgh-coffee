'use client'
import { memo, useEffect } from 'react'
import { TShop } from '@/types/shop-types'
import useShopsStore from '@/stores/coffeeShopsStore'
import { useIsOwner } from '@/hooks/useIsOwner'
import PanelHeader from './PanelHeader'
import PanelContent from './PanelContent'
import { OwnerStrip, useOwnerEditing } from './owner/OwnerEditing'

interface TProps {
  shop: TShop
}

const useLiveShop = (shop: TShop) =>
  useShopsStore(s => (s.currentShop.properties?.uuid === shop.properties.uuid ? s.currentShop : shop))

const useFreshOwnerShop = (uuid: string, isOwner: boolean) =>
  useEffect(() => {
    if (!isOwner) return
    fetch(`/api/shops/${uuid}/owner`)
      .then(res => (res.ok ? res.json() : null))
      .then(fresh => fresh && useShopsStore.getState().replaceShop(fresh))
      .catch(() => {})
  }, [uuid, isOwner])

function ShopDetailsBody(props: TProps) {
  const shop = useLiveShop(props.shop)
  const isOwner = useIsOwner(shop)
  const { editing, toggle, saved, state } = useOwnerEditing()
  useFreshOwnerShop(shop.properties.uuid, isOwner)

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <PanelHeader shop={shop} />
      {isOwner && <OwnerStrip editing={editing} saved={saved} onToggle={toggle} />}
      <PanelContent shop={shop} ownerEdit={isOwner && editing ? state : undefined} />
    </div>
  )
}

const ShopDetails = memo((props: TProps) => <ShopDetailsBody key={props.shop.properties.uuid} {...props} />)

ShopDetails.displayName = 'ShopDetails'
export default ShopDetails
