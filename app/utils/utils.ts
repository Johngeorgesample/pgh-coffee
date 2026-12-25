import { DbShop, TFeatureCollection, TShop, TShopRoaster } from '@/types/shop-types'
import { withCompanyVerification } from '@/app/utils/verification'
import { pittsburghToday } from '@/app/utils/hours'

export const SHOP_WITH_ROASTER_SELECT = '*, company:company_id(*), roasterRef:roaster_id(name, slug, company_id)'

// The roaster a shop serves (joined via roaster_id), flagged in-house when it
// belongs to the same company as the shop. Shared by every shop→feature path so
// the roaster card shows regardless of how a shop was selected (map vs. direct).
const toFeatureRoaster = (shop: DbShop): TShopRoaster | null =>
  shop.roasterRef
    ? {
        name: shop.roasterRef.name,
        slug: shop.roasterRef.slug,
        inHouse: !!shop.company?.id && shop.company.id === shop.roasterRef.company_id,
      }
    : null

const toFeature = (shop: DbShop): TShop => ({
  type: 'Feature',
  properties: {
    name: shop.name,
    company: shop.company,
    neighborhood: shop.neighborhood,
    website: shop.website,
    address: shop.address,
    photo: shop.photo ?? undefined,
    photos: shop.photos ?? undefined,
    uuid: shop.uuid,
    amenities: shop.amenities ?? undefined,
    roaster: toFeatureRoaster(shop),
    description: shop.description ?? undefined,
    verified: Boolean(withCompanyVerification(shop).is_verified),
    permanentlyClosed: shop.permanently_closed ?? undefined,
  },
  geometry: {
    type: 'Point',
    coordinates: [shop.longitude ?? 0, shop.latitude ?? 0],
  },
})

export const formatDataToGeoJSON = (shops: DbShop[]): TFeatureCollection => ({
  type: 'FeatureCollection',
  features: shops.map(toFeature),
})

export const formatDBShopAsFeature = (shop: DbShop): TFeatureCollection['features'][number] =>
  toFeature(shop)

export const parseYMDLocal = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat(undefined, { dateStyle: 'short' })

export const fmtYMD = (ymd?: string) => (ymd ? SHORT_DATE_FORMATTER.format(parseYMDLocal(ymd)) : '')

export const isPast = (ymd: string) => ymd < pittsburghToday()

/**
 * Synonym map for search functionality.
 * Each key maps to an array of alternative terms.
 * The map is automatically made bidirectional by expandSynonymMap().
 */
const baseSynonymMap: Record<string, string[]> = {
  '&': ['and', '+'],
  'no.': ['number'],
  'café': ['cafe', 'caffe'],
  'coffee': ['cofee'],
  'espresso': ['expresso'],
  'mt': ['mount', 'mt.'],
  'co.': ['company'],
  'thru': ['through'],
  'ghost': ['trace'],
  'boredom': ['heatcheck'],
  '19': ['nineteen'],
  'abbey': ['abby'],
  'tazza': ['taza'],
  'hilltop': ['thomas', 'fisk'],
  'centred': ['centered'],
  'klvn': ['kelvin'],
  'colombino': ['columbino'],
  'margaux': ['margo', 'margot'],
  'delanie': ['delaney'],
  "delanie's": ["delaney's"],
  'delanies': ['delaneys'],
  'wunderbar': ['wonderbar'],
  'kaibur': ['kyber'],
  'jazmin': ['jasmine'],
  'mediterra': ['meditera'],
  'lawrenceville': ['lville', 'larryville', 'lawerenceville', 'laurenceville'],
  'sewickley': ['sewickly'],
  'coraopolis': ['corapolis'],
  'allegheny': ['allegany'],
  'squirrel': ['squirel'],
}

// Multi-word equivalent names expanded bidirectionally in doesShopMatchFilter
// so connector words like "&" / "and" or spacing variants don't fail word-by-word matching.
export const phraseSynonymGroups = [
  ['hilltop', 'thomas & fisk', 'thomas and fisk'],
  ['south side', 'southside'],
  ['shadyside', 'shady side'],
  ['downtown', 'central business district', 'cbd'],
  ['mt. lebanon', 'mount lebanon', 'mt lebanon', 'lebo'],
  ['east liberty', 'eliberty', 'sliberty'],
  ['squirrel hill', 'squirrelhill', 'sq hill'],
  ['bloomfield', 'bloom field'],
  ['de fer', 'defer'],
  ['commonplace', 'common place'],
  ['redhawk', 'red hawk'],
  ['beanthru', 'bean thru'],
  ['redstart', 'red start'],
  ['prestogeorge', 'presto george'],
  ['labella', 'la bella'],
  ['pre amp', 'preamp'],
  ['coffeehouse', 'coffee house'],
  ['drive thru', 'drivethru'],
  ['ca phe', 'caphe'],
  ['opa fe', 'opafe'],
  ['ka fair', 'kafair'],
  ['roll up', 'rollup'],
  ['rosaflorida', 'rosa florida'],
  ['61b', '61 b'],
  ["rock 'n' joe", 'rock and joe'],
]

/**
 * Expands the base synonym map to be bidirectional.
 * For example, if '&' maps to ['and'], this ensures 'and' also maps to ['&'].
 */
const expandSynonymMap = (baseMap: Record<string, string[]>): Record<string, string[]> => {
  const expanded: Record<string, string[]> = {}

  // First, copy all base mappings
  Object.entries(baseMap).forEach(([key, values]) => {
    expanded[key] = [...values]
  })

  // Then, add reverse mappings
  Object.entries(baseMap).forEach(([key, values]) => {
    values.forEach((synonym) => {
      if (!expanded[synonym]) {
        expanded[synonym] = []
      }
      if (!expanded[synonym].includes(key)) {
        expanded[synonym].push(key)
      }
      // Also add other synonyms in the same group
      values.forEach((otherSynonym) => {
        if (otherSynonym !== synonym && !expanded[synonym].includes(otherSynonym)) {
          expanded[synonym].push(otherSynonym)
        }
      })
    })
  })

  return expanded
}

const synonymMap = expandSynonymMap(baseSynonymMap)

/**
 * Gets all synonym variations for a given search term.
 * Returns an array containing the original term plus all its synonyms.
 */
export const getSynonyms = (term: string): string[] => {
  const normalizedTerm = term.toLowerCase()
  const synonyms = synonymMap[normalizedTerm] || []
  return [normalizedTerm, ...synonyms]
}

const stripApostrophes = (text: string) => text.replace(/'/g, '')

export const collapseWhitespace = (text: string) => text.trim().replace(/\s+/g, ' ')

/**
 * Normalizes text for search by converting to lowercase, removing diacritical
 * marks, unifying curly apostrophes, and treating hyphens/dashes as word spaces.
 */
export const normalizeSearchText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[-–—]+/g, ' ')
}

const MAX_FILTER_VARIANTS = 64
const MAX_REMEMBERED_TEXTS = 1000

export const rememberByText = <T>(compute: (text: string) => T) => {
  const remembered = new Map<string, T>()
  return (text: string): T => {
    const known = remembered.get(text)
    if (known !== undefined) return known
    if (remembered.size >= MAX_REMEMBERED_TEXTS) remembered.clear()
    const value = compute(text)
    remembered.set(text, value)
    return value
  }
}

export const phraseRegex = rememberByText(
  (phrase: string) => new RegExp(`(?<![a-z0-9])${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`, 'i'),
)

const phraseSubstitutions = (variant: string) =>
  phraseSynonymGroups.flatMap((group) =>
    group.flatMap((phrase) => {
      const regex = phraseRegex(phrase)
      if (!regex.test(variant)) return []
      return group.filter((alt) => alt !== phrase).map((alt) => variant.replace(regex, alt))
    }),
  )

const expandFilterPhrases = rememberByText((normalizedFilter: string) => {
  const variants = [normalizedFilter]
  for (let i = 0; i < variants.length && variants.length < MAX_FILTER_VARIANTS; i++) {
    phraseSubstitutions(variants[i]).forEach((alt) => {
      if (!variants.includes(alt)) variants.push(alt)
    })
  }
  return variants
})

const wordPatterns = rememberByText((word: string) =>
  getSynonyms(word).map((synonym) => {
    const normalizedSynonym = normalizeSearchText(synonym)
    const escapedSynonym = normalizedSynonym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const isAlphanumeric = /^[a-z0-9]+$/i.test(normalizedSynonym)
    return isAlphanumeric
      ? new RegExp(`\\b${escapedSynonym}`, 'i')
      : new RegExp(`(?<![a-z0-9])${escapedSynonym}`, 'i')
  }),
)

const doesWordsMatch = (shopCardText: string, normalizedFilter: string) =>
  normalizedFilter.split(' ').every((word) => wordPatterns(word).some((regex) => regex.test(shopCardText)))

const ZIP_CODE_RE = /^\d{5}$/
const ADDRESS_ZIP_RE = /\b(\d{5})\b/
const STREET_ADDRESS_RE = /^\d+\s+(?:[nsew]\.?\s+)?[a-z]{2,}/i
const STREET_SUFFIX_RE =
  /\b(ave|avenue|st|street|rd|road|blvd|boulevard|dr|drive|ln|lane|way|pl|place|ct|court|pkwy|parkway|hwy|highway)\.?$/i

export const isZipQuery = (query: string) => ZIP_CODE_RE.test(query.trim())

export const extractZipCode = (address?: string) => address?.match(ADDRESS_ZIP_RE)?.[1] ?? ''

export const looksLikeAddressOrZip = (query: string) => {
  const trimmed = query.trim()
  return ZIP_CODE_RE.test(trimmed) || STREET_ADDRESS_RE.test(trimmed) || STREET_SUFFIX_RE.test(trimmed)
}

/**
 * Checks if a shop matches the given search filter.
 * Uses word boundary matching and synonym expansion for accurate filtering.
 * Matches the beginning of words (e.g., "common" matches "commonplace").
 */
export const doesShopMatchFilter = (
  shopName: string,
  shopNeighborhood: string,
  filter?: string,
  extraSearchText?: string,
): boolean => {
  if (!filter) return true

  const normalizedFilter = collapseWhitespace(normalizeSearchText(filter))
  if (!normalizedFilter) return true

  const shopCardText = normalizeSearchText(
    `${shopNeighborhood} ${shopName}${extraSearchText ? ` ${extraSearchText}` : ''}`,
  )
  if (expandFilterPhrases(normalizedFilter).some(variant => doesWordsMatch(shopCardText, variant))) {
    return true
  }

  const strippedFilter = collapseWhitespace(stripApostrophes(normalizedFilter))
  if (!strippedFilter) return false

  const strippedShopCardText = stripApostrophes(shopCardText)
  return expandFilterPhrases(strippedFilter).some(variant => doesWordsMatch(strippedShopCardText, variant))
}

export const getFeatureBounds = (shops: TShop[]) => {
  const lngs = shops.map(shop => shop.geometry.coordinates[0])
  const lats = shops.map(shop => shop.geometry.coordinates[1])
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)] as const
}
