import type { Metadata } from 'next'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import { notFound } from 'next/navigation'
import { preload } from 'react-dom'
import { getShopForSeo, buildShopMetadata, buildShopJsonLd, jsonLdToString } from '@/app/utils/seo'
import { areaForNeighborhood, areaPath } from '@/app/utils/neighborhoodAreas'
import { formatDBShopAsFeature } from '@/app/utils/utils'
import { isOptimizableImageUrl, SHOP_HERO_SIZES } from '@/app/utils/imageUrl'
import ShopSeed from './ShopSeed'

type Props = {
  params: Promise<{ slug: string }>
}

export const revalidate = 300

export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shop = await getShopForSeo((await params).slug)
  return shop ? buildShopMetadata(shop) : {}
}

function preloadHero(photo: string) {
  if (!isOptimizableImageUrl(photo)) return
  const { props } = getImageProps({ src: photo, alt: '', fill: true, sizes: SHOP_HERO_SIZES })
  preload(props.src, { as: 'image', imageSrcSet: props.srcSet, imageSizes: props.sizes, fetchPriority: 'high' })
}

export default async function ShopPage({ params }: Props) {
  // getShopForSeo is cache()-wrapped, so this shares the query generateMetadata
  // already ran for this request.
  const shop = await getShopForSeo((await params).slug)

  if (!shop) notFound()
  if (shop.photo) preloadHero(shop.photo)

  const area = areaForNeighborhood(shop.neighborhood)

  return (
    <>
      {!shop.permanently_closed && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToString(buildShopJsonLd(shop)) }} />
      )}
      {/* PanelHeader renders its own <h1> with the shop name, but only after
          client-side data fetching completes, so the server-rendered HTML
          has none. */}
      <h1 className="sr-only">{shop.name}</h1>
      {/* Crawlable (no-JS) internal link to the neighborhood landing page;
          the visible equivalent lives in the client-rendered PanelHeader. */}
      {!shop.permanently_closed && (
        <Link className="sr-only" tabIndex={-1} href={areaPath(area)}>
          Coffee shops in {area}
        </Link>
      )}
      {/* Seed the client store with the shop the server already fetched so
          useShopRouteSync short-circuits instead of re-fetching over the API. */}
      <ShopSeed shop={formatDBShopAsFeature(shop)} />
    </>
  )
}
