import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase.from('owners').select('company_id, shop_id').eq('user_id', user.id)
  if (error) {
    logger.error('Error fetching owner grants', { error: error.message })
    return NextResponse.json({ error: 'Error fetching owner grants' }, { status: 500 })
  }

  return NextResponse.json({
    companyIds: data.flatMap(row => row.company_id ?? []),
    shopIds: data.flatMap(row => row.shop_id ?? []),
  })
}
