'use client'

import { useJsonResource } from '@/hooks/useJsonResource'
import { EventCard, EventCardData } from './EventCard'
import { isPast } from '@/app/utils/utils'

export const Events = () => {
  const { data, error } = useJsonResource<EventCardData[]>('/api/events', { cache: 'no-store' })
  const events = Array.isArray(data) ? data : []
  const failed = error !== null

  const upcomingEvents = events
    .filter(e => !e.event_date || !isPast(e.event_date))
    // Soonest first; undated events sort to the end
    .sort((a, b) => {
      if (!a.event_date) return 1
      if (!b.event_date) return -1
      return a.event_date.localeCompare(b.event_date)
    })
  const pastEvents = events.filter(e => e.event_date && isPast(e.event_date))

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="mt-20 px-4 py-3">
        {failed && <p role="alert">Couldn’t load events. Try reopening the list.</p>}
        {/* Upcoming events */}
        {upcomingEvents.length > 0 && (
          <>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Upcoming</h2>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <ul className="list-none space-y-3">
              {upcomingEvents.map(entry => (
                <EventCard key={entry.id} entry={entry} />
              ))}
            </ul>
          </>
        )}

        {/* Past events */}
        {pastEvents.length > 0 && (
          <>
            <div className="mb-3 mt-6 flex items-center gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Past</h2>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <ul className="list-none space-y-3">
              {pastEvents.map(entry => (
                <EventCard key={entry.id} entry={entry} />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
