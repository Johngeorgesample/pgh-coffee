import { NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { visibleEvents, withInheritedVerification, type EventRow } from '@/app/utils/events'
import { pittsburghToday } from '@/app/utils/hours'
import { withMetrics } from '@/lib/withMetrics'
import { publicCacheHeaders, TIME_SENSITIVE_TTL } from '@/lib/cacheHeaders'

const fetchEvents = async (shopID: string, roasterID: string, upcomingOnly: boolean, limit: number) => {
  let query = visibleEvents()
    .order('event_date', { ascending: upcomingOnly })

  if (shopID) {
    query = query.eq('shop_id', shopID)
  }

  if (roasterID) {
    query = query.eq('roaster_id', roasterID)
  }

  if (upcomingOnly) {
    query = query.gte('event_date', pittsburghToday())
  }

  if (Number.isInteger(limit) && limit > 0) {
    query = query.limit(limit)
  }

  const { data, error } = await query

  if (error) {
    logger.error('Error fetching events', { error: error.message })
    return null
  }

  return (data as EventRow[]).map(withInheritedVerification)
}

// API Route Handler
async function handleGET(request: Request) {
  const { searchParams } = new URL(request.url)
  const shopID = searchParams.get('shop_id') ?? ''
  const roasterID = searchParams.get('roaster_id') ?? ''

  const upcomingOnly = searchParams.get('upcoming') === 'true'
  const limit = Number(searchParams.get('limit'))

  const events = await fetchEvents(shopID, roasterID, upcomingOnly, limit)

  if (!events) {
    return NextResponse.json({ error: 'Error fetching events' }, { status: 500 })
  }

  return NextResponse.json(events, { headers: publicCacheHeaders(TIME_SENSITIVE_TTL) })
}

export const GET = withMetrics('events', handleGET)
