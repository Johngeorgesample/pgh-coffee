import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { buildContentSlug } from '@/app/utils/slug'
import { getEventForSeo } from '@/app/utils/events'
import { buildEntryMetadata } from '@/app/utils/seo'

type Props = {
  params: Promise<{ slug: string }>
}

export const revalidate = 300

export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventForSeo((await params).slug)
  if (!event) return {}

  return buildEntryMetadata({
    name: event.title,
    description: event.description?.trim() || undefined,
    path: `/events/${buildContentSlug(event)}`,
  })
}

export default async function EventPage({ params }: Props) {
  if (!(await getEventForSeo((await params).slug))) notFound()

  return null
}
