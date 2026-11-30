import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { withMetrics } from '@/lib/withMetrics'
import { publicCacheHeaders, SHOP_DATA_TTL } from '@/lib/cacheHeaders'
import { fetchShopHours } from '@/lib/shopHours'

// A present day-row means open
// A missing day means closed
// Zero rows means we have no schedule to show
export const GET = withMetrics(
  'shops/hours/[uuid]',
  async (_req: NextRequest, props: { params: Promise<{ uuid: string }> }) => {
    const { uuid } = await props.params
    const { payload, error } = await fetchShopHours(uuid)
    if (error) {
      logger.error('Error fetching shop hours', { error: error.message })
      return NextResponse.json({ message: 'Error fetching shop hours' }, { status: 500 })
    }
    return NextResponse.json(payload, { headers: publicCacheHeaders(SHOP_DATA_TTL) })
  },
)
