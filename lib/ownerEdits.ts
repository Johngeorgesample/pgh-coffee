import { AMENITY_KEYS, findAmenityConflict } from '@/lib/amenities'

export const OWNER_NOTE_MAX = 300

export type OwnerField = 'owner_note' | 'website' | 'amenities'

export interface OwnerPatch {
  owner_note?: string | null
  website?: string | null
  amenities?: string[]
}

type ParseResult = { patch: OwnerPatch; error?: never } | { patch?: never; error: string }

const isHttpUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const parseNote = (note: unknown) => {
  if (note !== null && typeof note !== 'string') return { error: 'owner_note must be a string' }
  const trimmed = note?.trim() || null
  if (trimmed && trimmed.length > OWNER_NOTE_MAX) return { error: `owner_note must be ${OWNER_NOTE_MAX} characters or fewer` }
  return { value: trimmed }
}

const parseWebsite = (website: unknown) => {
  if (website !== null && typeof website !== 'string') return { error: 'website must be a string' }
  const trimmed = website?.trim() || null
  if (trimmed && !isHttpUrl(trimmed)) return { error: 'website must be an http(s) URL' }
  return { value: trimmed }
}

const parseAmenities = (amenities: unknown) => {
  if (!Array.isArray(amenities) || !amenities.every(a => (AMENITY_KEYS as readonly unknown[]).includes(a))) {
    return { error: 'Invalid amenity value' }
  }
  const conflict = findAmenityConflict(amenities)
  if (conflict) return { error: `Pick one ${conflict.label} answer` }
  return { value: Array.from(new Set(amenities as string[])) }
}

const PARSERS: Record<OwnerField, (v: unknown) => { value?: unknown; error?: string }> = {
  owner_note: parseNote,
  website: parseWebsite,
  amenities: parseAmenities,
}

const isPlainObject = (body: unknown): body is Record<string, unknown> =>
  typeof body === 'object' && body !== null && !Array.isArray(body)

export const parseOwnerPatch = (body: unknown): ParseResult => {
  if (!isPlainObject(body)) return { error: 'Body must be a JSON object' }
  const fields = (Object.keys(PARSERS) as OwnerField[]).filter(f => f in body)
  if (!fields.length) return { error: 'Nothing to update' }
  const patch: Record<string, unknown> = {}
  for (const field of fields) {
    const { value, error } = PARSERS[field](body[field])
    if (error) return { error }
    patch[field] = value
  }
  return { patch }
}
