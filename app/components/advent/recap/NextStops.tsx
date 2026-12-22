import { useAuth } from '@/app/components/AuthProvider'
import TrackedLink from '@/app/components/advent/TrackedLink'
import { Cup, RoasterWithShops, nextShop } from '@/app/utils/adventRecap'
import { buildShopSlug } from '@/app/utils/shopSlug'
import { useJsonResource } from '@/hooks/useJsonResource'
import type { DbShop } from '@/types/shop-types'

type Visit = { shop: { uuid: string } | null }

const destination = (slug: string, shop?: DbShop) =>
  shop
    ? { href: `/shops/${buildShopSlug(shop)}`, title: shop.name, place: shop.neighborhood }
    : { href: `/roasters/${slug}`, title: null, place: 'See the roaster' }

const NextStop = ({ cup, visited }: { cup: Cup; visited: Set<string> }) => {
  const slug = cup.day.roasterSlug!
  const { data, loading } = useJsonResource<RoasterWithShops>(`/api/roasters/${slug}`)
  if (loading) return null
  const { href, title, place } = destination(slug, data ? nextShop(data, visited) : undefined)
  return (
    <li>
      <TrackedLink
        href={href}
        event="AdventNextStopClicked"
        eventProps={{ roaster: slug, to: title ? 'shop' : 'roaster' }}
        className="block h-full rounded-lg border-2 border-gray-950 bg-white p-3 shadow-[3px_3px_0_#030712]"
      >
        <span className="block font-serif text-xl leading-tight">{title ?? cup.day.roasterName}</span>
        <span className="mt-1 block text-sm font-bold">{place}</span>
        <span className="mt-2 block text-sm">
          You gave {cup.day.roasterName} {cup.entry.rating} out of 5.
        </span>
      </TrackedLink>
    </li>
  )
}

export default function NextStops({ cups }: { cups: Cup[] }) {
  const { user } = useAuth()
  const { data, loading } = useJsonResource<Visit[]>('/api/visits', { key: user?.id })
  if (loading) return null
  const visited = new Set((data ?? []).flatMap(({ shop }) => shop?.uuid ?? []))
  return (
    <div className="mt-8">
      <h4 className="font-serif text-2xl tracking-tight">Where to next</h4>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {cups.map(cup => <NextStop key={cup.day.day} cup={cup} visited={visited} />)}
      </ul>
    </div>
  )
}
