import type { Metadata } from 'next'
import { getImageProps } from 'next/image'
import { preload } from 'react-dom'
import { getAllShopsForSeo, buildShopListJsonLd, jsonLdToString } from '@/app/utils/seo'
import { ADVENT_CTA_IMAGE_QUALITY, ADVENT_CTA_IMAGE_SIZES, adventTeaser } from '@/app/utils/advent'
import top from '@/public/advent/top.webp'

export const revalidate = 300

const description =
  "Explore independent coffee shops across Pittsburgh's neighborhoods — find your next favorite spot on the map."

const title = 'pgh.coffee | Pittsburgh coffee shops map'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: {
    siteName: 'pgh.coffee',
    title,
    description,
    url: '/',
  },
}

export default async function Home() {
  if (adventTeaser(new Date())) {
    const {
      props: { src, srcSet, sizes },
    } = getImageProps({
      src: top,
      alt: '',
      sizes: ADVENT_CTA_IMAGE_SIZES,
      quality: ADVENT_CTA_IMAGE_QUALITY,
    })
    preload(src, { as: 'image', imageSrcSet: srcSet, imageSizes: sizes, fetchPriority: 'high' })
  }

  const jsonLd = buildShopListJsonLd(await getAllShopsForSeo())

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToString(jsonLd) }} />
      {/* PanelHeader renders an <h1> with the shop name when a shop is selected,
          so this page-level h1 is only needed for the bare map view. */}
      <h1 className="sr-only">Pittsburgh coffee shop map | pgh.coffee</h1>
    </>
  )
}
