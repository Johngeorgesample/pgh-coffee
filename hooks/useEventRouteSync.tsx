import { useEffect } from 'react'
import { useParams, usePathname, useSearchParams } from 'next/navigation'
import usePanelStore from '@/stores/panelStore'
import type { EventCardData } from '@/app/components/EventCard'
import { EventDetails } from '@/app/components/EventDetails'
import { Events } from '@/app/components/Events'
import { clearOwnPanel } from './clearOwnPanel'
import { useJsonResource } from './useJsonResource'

/**
 * Syncs the panel from the events routes: `/events/{slug}` opens a single event,
 * `/?events` opens the events list. The `slug` param is shared by every
 * `[slug]` route, so the `/events/` pathname guard keeps this from firing on
 * shop/news pages.
 */
export const useEventRouteSync = () => {
  const { slug } = useParams<{ slug?: string }>()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const setPanelContent = usePanelStore(s => s.setPanelContent)

  const onEventRoute = pathname.startsWith('/events/')
  const hasEventsList = searchParams.has('events')
  const eventUrl = onEventRoute && slug ? `/api/events/by-slug/${encodeURIComponent(slug)}` : null
  const { data: event, error } = useJsonResource<EventCardData>(eventUrl)

  useEffect(() => {
    if (eventUrl) {
      if (event) setPanelContent(<EventDetails event={event} />, 'event')
      else if (error) console.error(error)
      return
    }

    if (hasEventsList) {
      setPanelContent(<Events />, 'events')
      return
    }

    clearOwnPanel('event', 'events')
  }, [eventUrl, event, error, hasEventsList, setPanelContent])
}
