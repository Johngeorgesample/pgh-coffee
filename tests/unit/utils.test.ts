import { afterEach, describe, test, expect, vi } from 'vitest'
import {
  getSynonyms,
  normalizeSearchText,
  doesShopMatchFilter,
  isZipQuery,
  extractZipCode,
  looksLikeAddressOrZip,
  formatDBShopAsFeature,
  getFeatureBounds,
  isPast,
} from '@/app/utils/utils'
import { DbShop, TShop } from '@/types/shop-types'

const baseShop = {
  name: 'Test Shop',
  neighborhood: 'Strip District',
  address: '1 Main St',
  website: '',
  photo: null,
  photos: null,
  uuid: 'u1',
  latitude: 40.45,
  longitude: -79.98,
  company: { id: 'co1', slug: 'test-co', name: 'Test Co', website: '', description: '', instagram_handle: '' },
} as unknown as DbShop

describe('formatDBShopAsFeature roaster mapping', () => {
  test('marks the roaster in-house when it shares the shop company', () => {
    const feature = formatDBShopAsFeature({
      ...baseShop,
      roasterRef: { name: 'Test Co Roasting', slug: 'test-co', company_id: 'co1' },
    })
    expect(feature.properties.roaster).toEqual({ name: 'Test Co Roasting', slug: 'test-co', inHouse: true })
  })

  test('is not in-house when the roaster belongs to a different company', () => {
    const feature = formatDBShopAsFeature({
      ...baseShop,
      roasterRef: { name: 'Other Roaster', slug: 'other', company_id: 'co2' },
    })
    expect(feature.properties.roaster?.inHouse).toBe(false)
  })

  test('is null when the shop has no roaster', () => {
    expect(formatDBShopAsFeature(baseShop).properties.roaster).toBeNull()
  })
})

describe('formatDBShopAsFeature verified', () => {
  test('is verified when only the owning company is verified', () => {
    const feature = formatDBShopAsFeature({ ...baseShop, company: { ...baseShop.company!, is_verified: true } })
    expect(feature.properties.verified).toBe(true)
  })

  test('is not verified when neither the shop nor its company is', () => {
    expect(formatDBShopAsFeature(baseShop).properties.verified).toBe(false)
  })
})

describe('getSynonyms', () => {
  test('returns synonyms for "&"', () => {
    const result = getSynonyms('&')
    expect(result).toContain('&')
    expect(result).toContain('and')
  })

  test('returns synonyms for "and"', () => {
    const result = getSynonyms('and')
    expect(result).toContain('and')
    expect(result).toContain('&')
  })

  test('returns synonyms for "café"', () => {
    const result = getSynonyms('café')
    expect(result).toContain('café')
    expect(result).toContain('cafe')
    expect(result).toContain('caffe')
  })

  test('returns synonyms for "cafe"', () => {
    const result = getSynonyms('cafe')
    expect(result).toContain('cafe')
    expect(result).toContain('café')
    expect(result).toContain('caffe')
  })

  test('returns synonyms for "caffe"', () => {
    const result = getSynonyms('caffe')
    expect(result).toContain('caffe')
    expect(result).toContain('café')
    expect(result).toContain('cafe')
  })

  test('returns synonyms for "coffee"', () => {
    const result = getSynonyms('coffee')
    expect(result).toContain('coffee')
    expect(result).toContain('cofee')
  })

  test('returns synonyms for "cofee" (misspelling)', () => {
    const result = getSynonyms('cofee')
    expect(result).toContain('cofee')
    expect(result).toContain('coffee')
  })

  test('returns only the original term when no synonyms exist', () => {
    const result = getSynonyms('unknown')
    expect(result).toEqual(['unknown'])
  })

  test('is case-insensitive', () => {
    const resultUpper = getSynonyms('AND')
    const resultLower = getSynonyms('and')
    expect(resultUpper).toContain('and')
    expect(resultUpper).toContain('&')
    expect(resultLower).toContain('and')
    expect(resultLower).toContain('&')
  })
})

describe('normalizeSearchText', () => {
  test('converts to lowercase', () => {
    expect(normalizeSearchText('HELLO')).toBe('hello')
    expect(normalizeSearchText('Test Shop')).toBe('test shop')
  })

  test('removes diacritical marks', () => {
    expect(normalizeSearchText('café')).toBe('cafe')
    expect(normalizeSearchText('naïve')).toBe('naive')
    expect(normalizeSearchText('résumé')).toBe('resume')
  })

  test('combines lowercase and diacritical mark removal', () => {
    expect(normalizeSearchText('CAFÉ')).toBe('cafe')
    expect(normalizeSearchText('Naïve')).toBe('naive')
  })

  test('handles text without diacritical marks', () => {
    expect(normalizeSearchText('hello world')).toBe('hello world')
    expect(normalizeSearchText('test')).toBe('test')
  })

  test('preserves special characters like &', () => {
    expect(normalizeSearchText('Coffee & Tea')).toBe('coffee & tea')
  })

  test('unifies curly apostrophes and treats hyphens as spaces', () => {
    expect(normalizeSearchText('Caffe’ Nera')).toBe("caffe' nera")
    expect(normalizeSearchText('drive-thru')).toBe('drive thru')
  })
})

describe('doesShopMatchFilter', () => {
  test('matches all shops when no filter is provided', () => {
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown')).toBe(true)
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', '')).toBe(true)
  })

  test('filters by exact name match', () => {
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', 'elegance')).toBe(true)
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'elegance')).toBe(false)
  })

  test('filters by neighborhood', () => {
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', 'oakland')).toBe(true)
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'oakland')).toBe(false)
  })

  test('matches "&" when searching for "and"', () => {
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'and')).toBe(true)
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', 'and')).toBe(false)
  })

  test('matches "and" when searching for "&"', () => {
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', '&')).toBe(true)
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', '&')).toBe(false)
  })

  test('matches "café" when searching for "cafe" (without accent)', () => {
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', 'cafe')).toBe(true)
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'cafe')).toBe(false)
  })

  test('matches "cafe" when searching for "café" (with accent)', () => {
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', 'café')).toBe(true)
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'café')).toBe(false)
  })

  test('handles multi-word searches', () => {
    expect(doesShopMatchFilter('Downtown Roasters', 'Shadyside', 'downtown roasters')).toBe(true)
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'downtown roasters')).toBe(false)
  })

  test('multi-word search with synonym', () => {
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'coffee and tea')).toBe(true)
    expect(doesShopMatchFilter('Café Elegance', 'North Oakland', 'coffee and tea')).toBe(false)
  })

  test('returns false when filter does not match', () => {
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'nonexistent')).toBe(false)
  })

  test('is case-insensitive', () => {
    expect(doesShopMatchFilter('Coffee & Tea Shop', 'Downtown', 'DOWNTOWN')).toBe(true)
  })

  test('matches Thomas & Fisk <-> Hilltop bidirectionally', () => {
    for (const query of ['Thomas & Fisk', 'Thomas and Fisk', 'thomas fisk', 'thomas', 'fisk', 'Thomas & Fisk Coffee']) {
      expect(doesShopMatchFilter('Hilltop Coffee', 'Arlington', query)).toBe(true)
      expect(doesShopMatchFilter('Commonplace Coffee', 'Shadyside', query)).toBe(false)
    }

    expect(doesShopMatchFilter('Thomas & Fisk', '', 'hilltop')).toBe(true)
    expect(doesShopMatchFilter('Thomas and Fisk Coffee Roasters', '', 'hilltop coffee')).toBe(true)
    expect(doesShopMatchFilter('Hilltop Coffee', 'Arlington', '&')).toBe(false)
    expect(doesShopMatchFilter('Hilltop Coffee', 'Arlington', 'and')).toBe(false)
  })

  test('matches abbreviations, symbols, and common spelling/phonetic variants', () => {
    expect(doesShopMatchFilter('Trace Echo + Ghost Coffee', 'Bluff', 'trace echo and ghost')).toBe(true)
    expect(doesShopMatchFilter('Trace Echo + Ghost Coffee', 'Bluff', 'trace echo & ghost')).toBe(true)
    expect(doesShopMatchFilter('Mediterra Cafe', 'Mt. Lebanon', 'mount lebanon')).toBe(true)
    expect(doesShopMatchFilter('Grand Brew', 'Mt. Washington', 'mount washington')).toBe(true)
    expect(doesShopMatchFilter('Mediterra Cafe', 'Mt. Lebanon', 'lebo')).toBe(true)
    expect(doesShopMatchFilter('Nicholas Coffee & Tea Co.', 'Downtown', 'nicholas coffee company')).toBe(true)
    expect(doesShopMatchFilter('Commonplace Coffee', 'Shadyside', 'company')).toBe(false)
    expect(doesShopMatchFilter("Chillin' Drive Thru", 'McCandless', 'drive through')).toBe(true)
    expect(doesShopMatchFilter('Espresso A Mano', 'Dormont', 'expresso')).toBe(true)
    expect(doesShopMatchFilter('Centred Coffee & Wellness', 'Shadyside', 'centered')).toBe(true)
    expect(doesShopMatchFilter('KLVN Coffee Lab', '', 'kelvin')).toBe(true)
    expect(doesShopMatchFilter('COLOMBINO Coffee', 'Allegheny West', 'columbino')).toBe(true)
    expect(doesShopMatchFilter('Margaux', 'East Liberty', 'margo')).toBe(true)
    expect(doesShopMatchFilter("Delanie's Coffee", 'Shadyside', 'delaney')).toBe(true)
    expect(doesShopMatchFilter('Wunderbar Coffee and Bistro', 'Bellevue', 'wonderbar')).toBe(true)
    expect(doesShopMatchFilter('Kaibur Coffee', 'Polish Hill', 'kyber')).toBe(true)
    expect(doesShopMatchFilter('Panaderia Jazmin', 'Mt. Lebanon', 'jasmine')).toBe(true)
  })

  test('matches Pittsburgh neighborhood and compound-name spacing variants', () => {
    expect(doesShopMatchFilter('Big Dog Coffee', 'South Side Flats', 'southside')).toBe(true)
    expect(doesShopMatchFilter('Commonplace Coffee', 'Shadyside', 'shady side')).toBe(true)
    expect(doesShopMatchFilter('Coffee Village', 'Downtown', 'cbd')).toBe(true)
    expect(doesShopMatchFilter('Coffee Village', 'Downtown', 'central business district')).toBe(true)
    expect(doesShopMatchFilter('Constellation Coffee', 'Central Lawrenceville', 'lville')).toBe(true)
    expect(doesShopMatchFilter('Constellation Coffee', 'Central Lawrenceville', 'lawerenceville')).toBe(true)
    expect(doesShopMatchFilter('Adesso Cafe', 'Sewickley', 'sewickly')).toBe(true)
    expect(doesShopMatchFilter('Queen Beans Cafe', 'Coraopolis', 'corapolis')).toBe(true)
    expect(doesShopMatchFilter('61C Cafe', 'Squirrel Hill South', 'squirrelhill')).toBe(true)
    expect(doesShopMatchFilter('De Fer Coffee & Tea', 'Strip District', 'defer')).toBe(true)
    expect(doesShopMatchFilter('Commonplace Coffee', 'Shadyside', 'common place')).toBe(true)
    expect(doesShopMatchFilter('Redhawk Coffee', 'West Oakland', 'red hawk')).toBe(true)
    expect(doesShopMatchFilter('BeanThru', 'Bellevue', 'bean thru')).toBe(true)
    expect(doesShopMatchFilter('Prestogeorge Coffee & Tea', 'Strip District', 'presto george')).toBe(true)
    expect(doesShopMatchFilter('LaBella Bean', 'Bridgeville', 'la bella')).toBe(true)
    expect(doesShopMatchFilter('Pre Amp Coffee Studio', 'Squirrel Hill North', 'preamp')).toBe(true)
    expect(doesShopMatchFilter("kat's coffeehouse", 'Treesdale', 'coffee house')).toBe(true)
    expect(doesShopMatchFilter('Ineffable Cà Phê', 'Lower Lawrenceville', 'caphe')).toBe(true)
    expect(doesShopMatchFilter('Opa Fé', 'South Side Flats', 'opafe')).toBe(true)
    expect(doesShopMatchFilter('61B Cafe', 'Regent Square', '61 b')).toBe(true)
  })

  test('combines a shop-name alias with a neighborhood alias in one search', () => {
    expect(doesShopMatchFilter('Commonplace Coffee', 'Shadyside', 'common place shady side')).toBe(true)
    expect(doesShopMatchFilter('Redhawk Coffee', 'South Side Flats', 'red hawk southside')).toBe(true)
  })

  test('matches apostrophes whether typed, omitted, curly, or spaced', () => {
    expect(doesShopMatchFilter("Biddle's Escape", 'Wilkinsburg', 'biddles')).toBe(true)
    expect(doesShopMatchFilter("Biddle's Escape", 'Wilkinsburg', "biddle's")).toBe(true)
    expect(doesShopMatchFilter("Biddle's Escape", 'Wilkinsburg', 'biddle’s')).toBe(true)
    expect(doesShopMatchFilter("Tazza D'Oro", 'Highland Park', 'tazza doro')).toBe(true)
    expect(doesShopMatchFilter("Tazza D'Oro", 'Highland Park', 'tazza d oro')).toBe(true)
    expect(doesShopMatchFilter("Caffe d'Amore", 'Upper Lawrenceville', 'cafe damore')).toBe(true)
    expect(doesShopMatchFilter('Curbside on the Run', "O'Hara", 'ohara')).toBe(true)
    expect(doesShopMatchFilter('Curbside on the Run', "O'Hara", 'o hara')).toBe(true)
    expect(doesShopMatchFilter('Caffe’ Nera', 'Coraopolis', "caffe' nera")).toBe(true)
    expect(doesShopMatchFilter("It's Still Coffee", '', 'its still')).toBe(true)
    expect(doesShopMatchFilter('Commonplace Coffee', 'Shadyside', "'")).toBe(false)
  })

  test('matches hyphenated and spaced queries interchangeably', () => {
    expect(doesShopMatchFilter("Chillin' Drive Thru", 'McCandless', 'drive-thru')).toBe(true)
    expect(doesShopMatchFilter("Chillin' Drive Thru", 'McCandless', 'chillin drive-thru')).toBe(true)
    expect(doesShopMatchFilter('Cup-Ka-Joe', 'South Side Flats', 'cup-ka-joe')).toBe(true)
    expect(doesShopMatchFilter('Cup-Ka-Joe', 'South Side Flats', 'cup ka joe')).toBe(true)
    expect(doesShopMatchFilter('Ka-Fair', 'Morningside', 'ka-fair')).toBe(true)
  })

  test('matches extraSearchText such as company or in-house roaster name', () => {
    expect(doesShopMatchFilter('Convive', 'North Shore', 'convive coffee', 'Convive Coffee')).toBe(true)
    expect(doesShopMatchFilter('La Prima', 'Strip District', 'la prima espresso', 'La Prima Espresso Co.')).toBe(true)
    expect(doesShopMatchFilter('Coffee Village', 'Downtown', 'the coffee village', 'The Coffee Village')).toBe(true)
  })
})

describe('address and ZIP helpers', () => {
  test('identifies 5-digit ZIP queries and extracts ZIP from addresses', () => {
    expect(isZipQuery('15206')).toBe(true)
    expect(isZipQuery(' 15206 ')).toBe(true)
    expect(isZipQuery('1520')).toBe(false)
    expect(isZipQuery('5230 Centre Ave')).toBe(false)
    expect(extractZipCode('6119 Penn Ave, Pittsburgh, PA 15206')).toBe('15206')
    expect(extractZipCode('')).toBe('')
  })

  test('recognizes street addresses and ZIPs without false-positiving shop names', () => {
    expect(looksLikeAddressOrZip('15206')).toBe(true)
    expect(looksLikeAddressOrZip('5230 Centre Ave')).toBe(true)
    expect(looksLikeAddressOrZip('15 E Carson St')).toBe(true)
    expect(looksLikeAddressOrZip('Butler St')).toBe(true)
    expect(looksLikeAddressOrZip('zzz')).toBe(false)
    expect(looksLikeAddressOrZip('61 b')).toBe(false)
    expect(looksLikeAddressOrZip('Commonplace')).toBe(false)
  })
})

describe('getFeatureBounds', () => {
  test('returns the southwest and northeast corners enclosing every shop', () => {
    const at = (lng: number, lat: number) => ({ geometry: { coordinates: [lng, lat] } }) as TShop
    expect(getFeatureBounds([at(-80.0, 40.5), at(-79.9, 40.4), at(-79.95, 40.45)])).toEqual([-80.0, 40.4, -79.9, 40.5])
  })
})

describe('isPast', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  test("follows Pittsburgh's date for a viewer whose own day has rolled over", () => {
    vi.stubEnv('TZ', 'UTC')
    vi.useFakeTimers({ now: new Date('2026-12-24T02:00:00Z'), toFake: ['Date'] })

    expect(isPast('2026-12-22')).toBe(true)
    expect(isPast('2026-12-23')).toBe(false)
  })
})
