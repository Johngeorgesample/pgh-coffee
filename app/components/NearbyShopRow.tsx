import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { TShop } from '@/types/shop-types'
import { TUnits } from '@/types/unit-types'
import useShopsStore from '@/stores/coffeeShopsStore'
import { useShopSelection } from '@/hooks'
import { generateDistanceText } from '@/app/components/ShopCard'
import VerifiedBadge from './VerifiedBadge'

interface IProps {
  shop: TShop
  distance?: string
  units?: TUnits
}

export default function NearbyShopRow(props: IProps) {
  const { handleShopSelect } = useShopSelection()
  const setHoveredShop = useShopsStore(s => s.setHoveredShop)

  const handleClick = () => handleShopSelect(props.shop)

  return (
    <li className="border-b border-stone-200">
      <button
        type="button"
        onMouseEnter={() => setHoveredShop(props.shop)}
        onMouseLeave={() => setHoveredShop(null)}
        onClick={handleClick}
        className="group flex w-full items-center gap-3 py-3 text-left cursor-pointer active:bg-stone-100"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 font-medium text-gray-900 group-hover:text-amber-700 transition-colors">
            <span className="truncate">{props.shop.properties.name}</span>
            {props.shop.properties.verified && <VerifiedBadge />}
          </span>
          <span className="block truncate text-sm text-gray-500">{props.shop.properties.neighborhood}</span>
        </span>

        {props.distance && props.units && (
          <span className="shrink-0 text-sm text-gray-500">
            {generateDistanceText({ units: props.units, distance: props.distance })}
          </span>
        )}

        <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-400 transition-colors group-hover:text-gray-600" aria-hidden="true" />
      </button>
    </li>
  )
}
