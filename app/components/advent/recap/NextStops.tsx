import { useAuth } from '@/app/components/AuthProvider'
import TrackedLink from '@/app/components/advent/TrackedLink'
import { Cup, RoasterWithShops, nextShop } from '@/app/utils/adventRecap'
import { buildShopSlug } from '@/app/utils/shopSlug'
import { useJsonResource } from '@/hooks/useJsonResource'
import type { DbShop } from '@/types/shop-types'
import { KICKER } from './styles'

type Visit = { shop: { uuid: string } | null }

const servesLine = (roaster: string, companyID: string | null, shop: DbShop) => {
  const isTheirs = shop.name === roaster || (companyID !== null && shop.company?.id === companyID)
  return isTheirs ? '' : ` · Serves ${roaster}`
}

const destination = ({ roasterName, roasterSlug }: Cup['day'], roaster: RoasterWithShops | null, visited: Set<string>) => {
  const shop = roaster ? nextShop(roaster, visited) : undefined
  return shop && roaster
    ? { to: 'shop', href: `/shops/${buildShopSlug(shop)}`, title: shop.name, place: `${shop.neighborhood}${servesLine(roasterName, roaster.company_id, shop)}` }
    : { to: 'roaster', href: `/roasters/${roasterSlug}`, title: roasterName, place: 'Meet the roaster' }
}

const NextStop = ({ day, visited }: { day: Cup['day']; visited: Set<string> }) => {
  const slug = day.roasterSlug!
  const { data, loading } = useJsonResource<RoasterWithShops>(`/api/roasters/${slug}`)
  if (loading) return null
  const { to, href, title, place } = destination(day, data, visited)
  return (
    <li className="border-t-4 border-gray-950">
      <TrackedLink
        href={href}
        event="AdventNextStopClicked"
        eventProps={{ roaster: slug, to }}
        className="block py-[0.3em] decoration-4 underline-offset-8 hover:underline"
      >
        {title}
        <span className="mt-2 block font-sans text-sm font-bold tracking-normal sm:text-base">{place}</span>
      </TrackedLink>
    </li>
  )
}

const useVisited = () => {
  const { user } = useAuth()
  const { data, loading } = useJsonResource<Visit[]>('/api/visits', { key: user?.id })
  return loading ? null : new Set((data ?? []).flatMap(({ shop }) => shop?.uuid ?? []))
}

export default function NextStops({ cups }: { cups: Cup[] }) {
  const visited = useVisited()
  return (
    <>
      <div>
        <p className={KICKER}>Where to go next</p>
        <p className="mt-1">Where to find the roasters you rated highest.</p>
      </div>
      <ul className="font-serif text-[12cqw] leading-none tracking-tight sm:text-[min(7.4cqw,4.25rem)]">
        {visited && cups.map(({ day }) => <NextStop key={day.day} day={day} visited={visited} />)}
      </ul>
    </>
  )
}
