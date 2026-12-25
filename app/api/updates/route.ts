import { NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { UPDATE_SELECT } from '@/app/utils/updates'
import { getClient } from '@/lib/supabase/server-client'
import { withMetrics } from '@/lib/withMetrics'
import { publicCacheHeaders, TIME_SENSITIVE_TTL } from '@/lib/cacheHeaders'

const fetchUpdates = async (shopID: string, limit: number) => {
  let query = getClient()
    .from('updates')
    .select(UPDATE_SELECT)
    .order('post_date', { ascending: false })

  if (shopID) {
    query = query.eq('shop_id', shopID)
  }

  if (Number.isInteger(limit) && limit > 0) {
    query = query.limit(limit)
  }

  const { data, error } = await query

  if (error) {
    logger.error('Error fetching updates', { error: error.message })
    return null
  }

  return data
}

async function handleGET(request: Request) {
  const { searchParams } = new URL(request.url)
  const shopID = searchParams.get('shop_id') ?? ''
  const limit = Number(searchParams.get('limit'))
  const updates = await fetchUpdates(shopID, limit)

  if (!updates) {
    return NextResponse.json({ error: 'Error fetching updates' }, { status: 500 })
  }

  return NextResponse.json(updates, { headers: publicCacheHeaders(TIME_SENSITIVE_TTL) })
}

export const GET = withMetrics('updates', handleGET)
