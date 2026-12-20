import { NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { getImageData, getSourceUrl, getAllShops, getAllRoasters, buildEntityContext, validateUUID, callAnthropicVision, getRoasterID } from '@/lib/capture'
import { getClient } from '@/lib/supabase/server-client'
import { withMetrics } from '@/lib/withMetrics'
import { pittsburghToday } from '@/app/utils/hours'

interface ExtractedUpdate {
  shop_name: string
  shop_uuid: string | null
  roaster_uuid: string | null
  title: string
  description: string
  event_date: string | null
  external_url: string | null
  type: string
  tags: string[]
}

function buildPrompt(entityContext: string): string {
  const today = pittsburghToday()
  return `This is an Instagram post from a Pittsburgh coffee shop sharing a general update (new menu, hours change, opening, closure, new offering, etc.). Extract details and respond ONLY with valid JSON, no other text:
{
  "shop_name": "coffee shop name shown or implied in the post",
  "shop_uuid": "uuid from the SHOPS list of the shop this update is about. If a brand has several locations and the post does not say which one, return null rather than guessing a branch.",
  "roaster_uuid": "uuid from the ROASTERS list of the roaster this update is about. Null if a roaster is only mentioned in passing.",
  "title": "concise update title (e.g. Summer Menu Launch, New Hours, Temporary Closure)",
  "description": "post body text, cleaned up and readable. Replace any first-person language (we, I, our, my) with the shop's name",
  "event_date": "YYYY-MM-DD if a relevant date is mentioned. Today is ${today}. If no year is shown, pick the year that puts the date closest to today. Null if no date is mentioned.",
  "external_url": "any relevant link visible in the post such as a menu or ordering link, otherwise null",
  "type": "pick the single most relevant from: opening, closure, temporary closure, coming soon, seasonal, menu, offering",
  "tags": ["pick all relevant from: opening, closure, temporary closure, coming soon, seasonal, menu, offering"]
}${entityContext}`
}

async function handlePOST(request: Request) {
  const secret = request.headers.get('x-capture-secret')
  if (secret !== process.env.CAPTURE_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 500 })
  }

  const imageData = await getImageData(request)
  if (!imageData) {
    return NextResponse.json({ error: 'No image provided' }, { status: 400 })
  }

  const [shops, roasters] = await Promise.all([getAllShops(), getAllRoasters()])

  let extracted: ExtractedUpdate
  try {
    extracted = await callAnthropicVision<ExtractedUpdate>(
      buildPrompt(buildEntityContext(shops, roasters)),
      imageData.base64Image,
      imageData.mediaType,
    )
  } catch (error) {
    logger.error('Failed to extract update from image', { error: String(error) })
    return NextResponse.json({ error: 'Failed to analyze image' }, { status: 500 })
  }

  const shop = validateUUID(shops, extracted.shop_uuid)
  const roaster = validateUUID(roasters, extracted.roaster_uuid)
  const roasterId = roaster?.uuid ?? (shop ? await getRoasterID(shop.uuid) : null)
  const supabase = getClient()

  const { error: insertError } = await supabase
    .from('updates')
    .insert([{
      title: extracted.title,
      description: extracted.description,
      // A menu or ordering link beats the Instagram permalink the Shortcut sends.
      url: extracted.external_url ?? getSourceUrl(request),
      type: extracted.type,
      tags: extracted.tags,
      event_date: extracted.event_date,
      post_date: pittsburghToday(),
      shop_id: shop?.uuid ?? null,
      roaster_id: roasterId,
    }])

  if (insertError) {
    logger.error('Failed to insert update', { error: insertError.message })
    return NextResponse.json({ error: 'Failed to save update' }, { status: 500 })
  }

  return NextResponse.json({
    extracted,
    shop_matched: shop ? { name: shop.name, neighborhood: shop.neighborhood } : null,
    roaster_matched: roaster?.name ?? null,
    message: 'Inserted into updates and live immediately.',
  }, { status: 201 })
}

export const POST = withMetrics('updates/capture:POST', handlePOST)
