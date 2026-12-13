import { ImageResponse } from 'next/og'
import { ogFonts } from '@/app/utils/ogFonts'
import { getEventForSeo } from '@/app/utils/events'
import { OG_IMAGE_SIZE, OG_CONTENT_TYPE } from '@/app/utils/ogTheme'
import { OgPhotoCard } from '@/app/utils/ogPhotoCard'

export const size = OG_IMAGE_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = 'pgh.coffee event'

type OgEvent = { title: string; image_url?: string | null; shop?: { name?: string; photo?: string | null } | null; roaster?: { name?: string } | null }

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const event = (await getEventForSeo((await params).slug)) as OgEvent | null
  const host = event?.shop?.name ?? event?.roaster?.name
  const subtitle = ['Event', host].filter(Boolean).join(' · ')

  return new ImageResponse(
    <OgPhotoCard photo={event?.image_url || event?.shop?.photo || null} title={event?.title ?? 'pgh.coffee'} subtitle={subtitle} />,
    { ...size, fonts: ogFonts },
  )
}
