import { getClient } from '@/lib/supabase/server-client'
import type { HoursRow } from '@/app/utils/hours'

export type HoursSource = 'google_places' | 'manual' | 'shop_submitted'

export interface ShopHoursPayload {
  hours: HoursRow[]
  updatedAt: string | null
  source: HoursSource | null
}

export const fetchShopHours = async (uuid: string) => {
  const [hours, meta] = await Promise.all([
    getClient()
      .from('shop_hours')
      .select('day_of_week, opens_at, closes_at, spans_midnight')
      .eq('shop_uuid', uuid)
      .order('day_of_week', { ascending: true })
      .order('opens_at', { ascending: true }),
    getClient().from('shop_hours_updated').select('updated_at, source').eq('shop_uuid', uuid).maybeSingle(),
  ])
  const error = hours.error ?? meta.error
  if (error) return { error }
  const payload: ShopHoursPayload = {
    hours: hours.data ?? [],
    updatedAt: meta.data?.updated_at ?? null,
    source: meta.data?.source ?? null,
  }
  return { payload }
}
