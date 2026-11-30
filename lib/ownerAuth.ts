import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { logger } from '@/lib/logger'

export const authorizeOwner = async (supabase: SupabaseClient, uuid: string) => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const { data: isOwner, error } = await supabase.rpc('is_shop_owner', { shop_uuid: uuid })
  if (error) {
    logger.error('Error checking shop ownership', { error: error.message, uuid })
    return { response: NextResponse.json({ error: 'Error checking ownership' }, { status: 500 }) }
  }
  if (!isOwner) return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { user }
}
