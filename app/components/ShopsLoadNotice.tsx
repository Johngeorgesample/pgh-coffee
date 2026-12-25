import useShopsStore from '@/stores/coffeeShopsStore'
import LoadNotice from './LoadNotice'

export default function ShopsLoadNotice() {
  const shopsFailed = useShopsStore(s => s.shopsFailed)
  const fetchCoffeeShops = useShopsStore(s => s.fetchCoffeeShops)
  if (!shopsFailed) return null

  return <LoadNotice message="The shops didn’t load." action="Try again" onAction={fetchCoffeeShops} />
}
