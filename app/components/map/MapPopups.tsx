'use client'

import ShopPopup from '../ShopPopup'
import type { TShop } from '@/types/shop-types'

export interface HoverPopupInfo {
  longitude: number
  latitude: number
  name: string
  neighborhood: string
  photo: string | null
  uuid: string
}

interface MapPopupsProps {
  showAllPopups: boolean
  shopsInView: TShop[]
  displayedShops: TShop[]
  selectedUuid?: string
  popupInfo: HoverPopupInfo | null
  onSelectShop: (shop: TShop) => void
}

export default function MapPopups({
  showAllPopups,
  shopsInView,
  displayedShops,
  selectedUuid,
  popupInfo,
  onSelectShop,
}: MapPopupsProps) {
  if (showAllPopups) {
    return (
      <>
        {shopsInView
          .filter(shop => shop.properties.uuid !== selectedUuid)
          .map(shop => (
            <ShopPopup
              key={shop.properties.uuid}
              longitude={shop.geometry.coordinates[0]}
              latitude={shop.geometry.coordinates[1]}
              name={shop.properties.name}
              neighborhood={shop.properties.neighborhood}
              photo={shop.properties.photo || null}
              onClick={() => onSelectShop(shop)}
            />
          ))}
      </>
    )
  }

  if (!popupInfo) return null

  return (
    <ShopPopup
      longitude={popupInfo.longitude}
      latitude={popupInfo.latitude}
      name={popupInfo.name}
      neighborhood={popupInfo.neighborhood}
      photo={popupInfo.photo}
      onClick={() => {
        const shop = displayedShops.find(s => s.properties.uuid === popupInfo.uuid)
        if (shop) onSelectShop(shop)
      }}
    />
  )
}
