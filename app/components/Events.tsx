'use client'

import { useEffect, useState } from 'react'
import { EventCard, EventCardData } from './EventCard'
import { isPast } from '@/app/utils/utils'

const fetchEvents = async (signal: AbortSignal) => {
  const res = await fetch('/api/events', { cache: 'no-store', signal })
  if (!res.ok) throw new Error(`Unable to load events (${res.status})`)
  return (await res.json()) as EventCardData[]
}

export const Events = () => {
  const [events, setEvents] = useState<EventCardData[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchEvents(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setEvents(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])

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
