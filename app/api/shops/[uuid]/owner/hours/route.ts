import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { authorizeOwner } from '@/lib/ownerAuth'
import { parseOwnerHours } from '@/lib/ownerHours'
import { fetchShopHours } from '@/lib/shopHours'

type Props = { params: Promise<{ uuid: string }> }

const respondWithHours = async (uuid: string) => {
  const { payload, error } = await fetchShopHours(uuid)
  if (error) return NextResponse.json({ error: 'Error fetching hours' }, { status: 500 })
  return NextResponse.json(payload, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(_req: Request, props: Props) {
  const { uuid } = await props.params
  const { response } = await authorizeOwner(await createClient(), uuid)
  return response ?? respondWithHours(uuid)
}

export async function PUT(request: Request, props: Props) {
  const { uuid } = await props.params
  const parsed = parseOwnerHours(await request.json().catch(() => null))
  if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const supabase = await createClient()
  const { user, response } = await authorizeOwner(supabase, uuid)
  if (response) return response

  const { error } = await supabase.rpc('set_owner_hours', { shop_uuid: uuid, rows: parsed.rows })
  if (error) {
    logger.error('Error saving owner hours', { error: error.message, uuid })
    return NextResponse.json({ error: 'Error saving hours' }, { status: 500 })
  }

  logger.info('owner_edit', { shop: uuid, fields: 'hours', userID: user.id })
  return respondWithHours(uuid)
}
