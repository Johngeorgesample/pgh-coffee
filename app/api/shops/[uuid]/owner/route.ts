import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { formatDBShopAsFeature, SHOP_WITH_ROASTER_SELECT } from '@/app/utils/utils'
import { parseOwnerPatch } from '@/lib/ownerEdits'
import { authorizeOwner } from '@/lib/ownerAuth'

type Props = { params: Promise<{ uuid: string }> }

export async function GET(_req: Request, props: Props) {
  const { uuid } = await props.params
  const supabase = await createClient()
  const { response } = await authorizeOwner(supabase, uuid)
  if (response) return response

  const { data, error } = await supabase.from('shops').select(SHOP_WITH_ROASTER_SELECT).eq('uuid', uuid).single()
  if (error) return NextResponse.json({ error: 'Error fetching shop' }, { status: 500 })
  return NextResponse.json(formatDBShopAsFeature(data), { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function PATCH(request: Request, props: Props) {
  const { uuid } = await props.params
  const parsed = parseOwnerPatch(await request.json().catch(() => null))
  if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const { patch } = parsed

  const supabase = await createClient()
  const { user, response } = await authorizeOwner(supabase, uuid)
  if (response) return response

  const { data, error } = await supabase
    .from('shops')
    .update(patch)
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
