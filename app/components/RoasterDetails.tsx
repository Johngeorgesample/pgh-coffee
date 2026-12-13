'use client'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline'
import { Flame, Instagram } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'
import { useAnalytics } from '@/hooks'
import { useSeededFetch } from '@/hooks/useSeededFetch'
import RoasterShops, { partitionRoasterShops } from '@/app/components/RoasterShops'
import VerifiedBadge from '@/app/components/VerifiedBadge'
import ClaimButton from '@/app/components/ClaimButton'
import ShopPhoto from '@/app/components/ShopPhoto'
import useShopsStore from '@/stores/coffeeShopsStore'
import { formatDataToGeoJSON } from '../utils/utils'
import { DbShop, TShop } from '@/types/shop-types'

interface TRoaster {
  id: string
  name: string
  slug: string
  company_id: string | null
  logo: string | null
  logo_dark_bg?: boolean
  website: string | null
  instagram: string | null
  description: string | null
  is_verified?: boolean
  company?: {
    name: string
    slug: string
  }
  shops?: DbShop[]
}

export const RoasterDetails = ({ slug }: { slug: string }) => {
  const setOverrideShops = useShopsStore(s => s.setOverrideShops)
  const { data: roaster, loading } = useSeededFetch<TRoaster>(`roaster:${slug}`, `/api/roasters/${slug}`)
  const plausible = useAnalytics()

  useEffect(() => {
    if (roaster) plausible('RoasterView', { props: { roasterName: roaster.name, roasterSlug: slug } })
  }, [roaster, slug, plausible])

  useEffect(() => {
    if (roaster?.shops && roaster.shops.length > 0) {
      setOverrideShops(formatDataToGeoJSON(roaster.shops))
    }
    return () => setOverrideShops(null)
  }, [roaster, setOverrideShops])

  if (loading) {
    return (
      <div className="flex h-full flex-col overflow-y-auto animate-pulse">
        <div className="h-56 sm:h-64 bg-gray-200 shrink-0" />
        <div className="px-6 lg:px-4 py-6 flex flex-col">
          <div className="flex gap-2 mb-4">
            <div className="h-8 w-24 bg-gray-200 rounded-full" />
            <div className="h-8 w-24 bg-gray-200 rounded-full" />
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded w-full" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
          </div>
        </div>
      </div>
    )
  }

  if (!roaster) return <p className="px-6 lg:px-4 mt-24 lg:mt-16">Roaster not found</p>

  const shops = roaster.shops ? formatDataToGeoJSON(roaster.shops).features : []

  return (
    <div className="flex h-full flex-col overflow-y-auto [scrollbar-gutter:stable]">
      <RoasterHero shops={shops} />
      <div className="relative px-6 lg:px-4 pb-6 flex flex-col">
        {roaster.logo ? (
          <RoasterLogo src={roaster.logo} name={roaster.name} darkBg={roaster.logo_dark_bg} />
        ) : (
          <div className="pt-5" />
        )}
        <span className="inline-flex w-fit items-center gap-1.5 bg-yellow-300 text-gray-950 px-2.5 py-1 rounded-full text-xs font-semibold">
          <Flame className="w-3.5 h-3.5" />
          Coffee roaster
        </span>
        <h1 className="mt-2 flex items-center gap-1.5 text-3xl sm:text-4xl font-serif tracking-tight leading-tight">
          {roaster.name}
          {roaster.is_verified && <VerifiedBadge className="mt-1" />}
        </h1>
        {roaster.company && (
          <div className="mt-1 text-sm text-gray-500">
            Part of{' '}
            <Link href={`/companies/${roaster.company.slug}`} className="font-medium text-gray-700 hover:underline">
              {roaster.company.name}
            </Link>
          </div>
        )}
        <ShopCountLine shops={shops} />

        {(roaster.instagram || roaster.website) && (
          <div className="flex gap-2 mt-4">
            {roaster.instagram && (
              <a
                href={`https://www.instagram.com/${roaster.instagram}/`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  plausible('RoasterInstagramClick', {
                    props: { roasterName: roaster.name, roasterSlug: roaster.slug },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-sm hover:bg-gray-100 transition ease-out active:scale-95"
              >
                <Instagram className="h-4 w-4" />
                Instagram
              </a>
            )}
            {roaster.website && (
              <a
                href={roaster.website}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  plausible('RoasterWebsiteClick', {
                    props: { roasterName: roaster.name, roasterSlug: roaster.slug },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-sm hover:bg-gray-100 transition ease-out active:scale-95"
              >
                <ArrowTopRightOnSquareIcon className="h-4 w-4" />
                Website
              </a>
            )}
          </div>
        )}

        {roaster.description && (
          <p className="mt-4 text-sm text-gray-600 leading-relaxed">{roaster.description}</p>
        )}

        {!roaster.is_verified && (
          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-sm text-gray-500">Run {roaster.name}?</p>
            <ClaimButton href={`/claim?roaster=${slug}`} label="Claim this roaster" />
          </div>
        )}

        {shops.length > 0 && (
          <div className="mt-5">
            <RoasterShops shops={shops} roasterName={roaster.name} />
          </div>
        )}
      </div>
    </div>
  )
}

function RoasterHero({ shops }: { shops: TShop[] }) {
  const { own } = partitionRoasterShops(shops)
  const photos = (own.length > 0 ? own : shops).flatMap(s => s.properties.photo?.trim() || []).slice(0, 3)

  if (photos.length === 0) return <div className="h-32 shrink-0 bg-gradient-to-br from-stone-700 to-stone-900" />

  return (
    <div className={`grid h-56 shrink-0 gap-0.5 sm:h-64 ${photos.length === 3 ? 'grid-cols-3 grid-rows-2' : photos.length === 2 ? 'grid-cols-2' : ''}`}>
      {photos.map((src, i) => (
        <div key={src} className={`relative ${photos.length === 3 && i === 0 ? 'col-span-2 row-span-2' : ''}`}>
          <ShopPhoto src={src} alt="" sizes="(max-width: 1024px) 100vw, 420px" />
        </div>
      ))}
    </div>
  )
}

function RoasterLogo({ src, name, darkBg }: { src: string; name: string; darkBg?: boolean }) {
  return (
    <div
      className={`-mt-10 mb-3 flex h-20 w-fit min-w-20 max-w-44 items-center justify-center rounded-2xl p-2 shadow-lg ring-4 ring-white ${darkBg ? 'bg-gray-950' : 'bg-white'}`}
    >
      <img src={src} alt={`${name} logo`} className="max-h-full max-w-full object-contain" />
    </div>
  )
}

function ShopCountLine({ shops }: { shops: TShop[] }) {
  const { own, partners } = partitionRoasterShops(shops)
  if (shops.length === 0) return null
  const text =
    own.length > 0 && partners.length > 0
      ? `${own.length} cafés · served at ${partners.length} more`
      : `Served at ${shops.length} ${shops.length === 1 ? 'café' : 'cafés'}`
  return <p className="mt-1 text-sm text-gray-500">{text}</p>
}
