import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { formatDBShopAsFeature, SHOP_WITH_ROASTER_SELECT } from '@/app/utils/utils'
import { parseOwnerPatch } from '@/lib/ownerEdits'

type Props = { params: Promise<{ uuid: string }> }

const authorize = async (supabase: SupabaseClient, uuid: string) => {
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

export async function GET(_req: Request, props: Props) {
  const { uuid } = await props.params
  const supabase = await createClient()
  const { response } = await authorize(supabase, uuid)
  if (response) return response

  const { data, error } = await supabase.from('shops').select(SHOP_WITH_ROASTER_SELECT).eq('uuid', uuid).single()
  if (error) return NextResponse.json({ error: 'Error fetching shop' }, { status: 500 })
  return NextResponse.json(formatDBShopAsFeature(data), { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function PATCH(request: Request, props: Props) {
  const { uuid } = await props.params
  const body = await request.json().catch(() => null)
  const parsed = parseOwnerPatch(body ?? {})
  if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const { patch } = parsed

  const supabase = await createClient()
  const { user, response } = await authorize(supabase, uuid)
  if (response) return response

  const update = 'owner_note' in patch ? { ...patch, owner_note_updated_at: new Date().toISOString() } : patch
  const { data, error } = await supabase
    .from('shops')
    .update(update)
    .eq('uuid', uuid)
    .select(SHOP_WITH_ROASTER_SELECT)
    .single()

  if (error) {
    logger.error('Error saving owner edit', { error: error.message, uuid })
    return NextResponse.json({ error: 'Error saving changes' }, { status: 500 })
  }

  logger.info('owner_edit', { shop: uuid, shopName: data.name, fields: Object.keys(patch).join(','), userID: user.id })
  return NextResponse.json(formatDBShopAsFeature(data))
}
