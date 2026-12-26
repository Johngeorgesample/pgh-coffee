import Image from 'next/image'
import { useAuth } from '@/app/components/AuthProvider'
import TrackedLink from '@/app/components/advent/TrackedLink'
import { Cup, RoasterWithShops, nextShop } from '@/app/utils/adventRecap'
import { buildShopSlug } from '@/app/utils/shopSlug'
import { useJsonResource } from '@/hooks/useJsonResource'
import top from '@/public/advent/top.webp'
import type { DbShop } from '@/types/shop-types'
import { TITLE } from './styles'

type Visit = { shop: { uuid: string } | null }

const destination = (slug: string, shop?: DbShop) =>
  shop
    ? { href: `/shops/${buildShopSlug(shop)}`, title: shop.name, place: shop.neighborhood }
    : { href: `/roasters/${slug}`, title: null, place: 'Meet the roaster' }

const NextStop = ({ cup, visited }: { cup: Cup; visited: Set<string> }) => {
  const slug = cup.day.roasterSlug!
  const { data, loading } = useJsonResource<RoasterWithShops>(`/api/roasters/${slug}`)
  if (loading) return null
  const { href, title, place } = destination(slug, data ? nextShop(data, visited) : undefined)
  return (
    <li className="border-t-2 border-gray-950/20">
      <TrackedLink
        href={href}
        event="AdventNextStopClicked"
        eventProps={{ roaster: slug, to: title ? 'shop' : 'roaster' }}
        className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5 hover:underline"
      >
        <span className="font-serif text-xl sm:text-2xl">{title ?? cup.day.roasterName}</span>
        <span className="text-sm">{place}</span>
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
      <Image src={top} alt="" sizes="(min-width: 1024px) 860px, 100vw" className="absolute inset-x-0 top-0 h-36 w-full border-b-4 border-gray-950 object-cover sm:h-48" />
      <p className={TITLE}>Where to go next</p>
      <p className="mt-2 text-lg">Where to find the roasters you rated highest.</p>
      <ul className="mt-4">
        {visited && cups.map(cup => <NextStop key={cup.day.day} cup={cup} visited={visited} />)}
      </ul>
    </>
  )
}
