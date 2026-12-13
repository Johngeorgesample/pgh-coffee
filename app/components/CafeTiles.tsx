'use client'

import { TShop } from '@/types/shop-types'
import { useShopSelection } from '@/hooks'
import useShopsStore from '@/stores/coffeeShopsStore'
import ShopPhoto from '@/app/components/ShopPhoto'

export function useShopInteractions(shop: TShop) {
  const { handleShopSelect } = useShopSelection()
  const setHoveredShop = useShopsStore(s => s.setHoveredShop)
  return {
    onClick: () => handleShopSelect(shop),
    onMouseEnter: () => setHoveredShop(shop),
    onMouseLeave: () => setHoveredShop(null),
  }
}

const street = (address: string) => address.split(',')[0]

function CafeTile({ shop, showStreet }: { shop: TShop; showStreet: boolean }) {
  const { photo, neighborhood, name, address } = shop.properties
  return (
    <button
      type="button"
      {...useShopInteractions(shop)}
      className="group relative block h-full w-full overflow-hidden rounded-lg bg-yellow-200 text-left shadow-md transition-transform ease-out active:scale-[0.97] motion-reduce:active:scale-100"
    >
      {photo && <ShopPhoto src={photo} alt={name} sizes="(max-width: 1024px) 100vw, 420px" />}
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <span className="absolute right-2 bottom-1.5 left-2 text-white">
        <span className="block truncate font-semibold">{neighborhood}</span>
        {showStreet && <span className="block truncate text-xs text-white/80">{street(address)}</span>}
      </span>
    </button>
  )
}

const repeatedNeighborhoods = (shops: TShop[]) => {
  const counts = new Map<string, number>()
  for (const s of shops) counts.set(s.properties.neighborhood, (counts.get(s.properties.neighborhood) ?? 0) + 1)
  return new Set(Array.from(counts).filter(([, n]) => n > 1).map(([hood]) => hood))
}

export default function CafeTiles({ shops }: { shops: TShop[] }) {
  const repeated = repeatedNeighborhoods(shops)
  return (
    <ul className="grid grid-cols-2 gap-2">
      {shops.map(shop => (
        <li key={shop.properties.uuid} className={`h-28 ${shops.length % 2 === 1 ? 'first:col-span-2 first:h-36' : ''}`}>
          <CafeTile shop={shop} showStreet={repeated.has(shop.properties.neighborhood)} />
        </li>
      ))}
    </ul>
  )
}
