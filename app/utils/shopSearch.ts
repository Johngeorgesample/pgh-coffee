import type { TShop } from '@/types/shop-types'
import { areaForNeighborhood } from '@/app/utils/neighborhoodAreas'
import { SEARCH_TERMS, type SearchTerm } from '@/app/utils/searchVocabulary'
import { collapseWhitespace, createShopFilter, normalizeSearchText, phraseRegex, placeNames } from '@/app/utils/utils'

type Recognised = { phrase: string; terms: SearchTerm[] }
type ParsedSearch = { groups: Recognised[][]; rest: string; isNegated: boolean }

const FILLER_WORDS = new Set(
  ('a an and allow allowed area around best cafe cafes coffee easy for free friendly from good has have in is me my near ' +
    'on or pa pgh pittsburgh place places public shop shops somewhere spots that the to township w with').split(' '),
)

const NEGATION = /(?<!\S)(?:no|not|without)(?!\S)/g

const unique = <T,>(items: T[]) => Array.from(new Set(items))

const phrasesOf = (terms: SearchTerm[]) =>
  unique(terms.flatMap(term => term.phrases)).sort((a, b) => b.length - a.length)

const PHRASES = phrasesOf(SEARCH_TERMS)

const cleanQuery = (query: string) => collapseWhitespace(normalizeSearchText(query).replace(/[,/?!;:()"“”]/g, ' '))

const withoutSpaces = (text: string) => cleanQuery(text).replace(/[^a-z0-9]/g, '')

const isMeaningful = (word: string) => /[a-z0-9]/.test(word) && !FILLER_WORDS.has(word)

const withoutFiller = (text: string) => text.split(' ').filter(isMeaningful).join(' ')

const isOrConnector = (text: string) =>
  text
    .split(' ')
    .filter(word => word === 'or' || isMeaningful(word))
    .join(' ') === 'or'

const hasNegation = (text: string, unmatched: string) =>
  Array.from(unmatched.matchAll(NEGATION)).some(({ 0: word, index }) => index + word.length < text.length)

const neighborhoodTerms = (shops: TShop[]): SearchTerm[] => {
  const neighborhoods = unique(shops.map(shop => shop.properties.neighborhood)).filter(Boolean)
  const taken = new Set(PHRASES)
  return unique([...neighborhoods.map(areaForNeighborhood), ...neighborhoods]).map(label => {
    const phrases = unique(placeNames(cleanQuery(label))).filter(phrase => !taken.has(phrase))
    phrases.forEach(phrase => taken.add(phrase))
    const included = neighborhoods.filter(name => name === label || areaForNeighborhood(name) === label)
    return { kind: 'place', label, neighborhoods: included, phrases }
  })
}

const parseSearch = (query: string, shops: TShop[]): ParsedSearch => {
  const text = cleanQuery(query)
  const vocabulary = /\bor\b/.test(text) ? [...SEARCH_TERMS, ...neighborhoodTerms(shops)] : SEARCH_TERMS
  let rest = text
  const recognised: (Recognised & { start: number; end: number })[] = []
  for (const phrase of phrasesOf(vocabulary)) {
    const regex = phraseRegex(phrase)
    for (let match = regex.exec(rest); match; match = regex.exec(rest)) {
      const start = match.index
      const end = start + phrase.length
      recognised.push({ phrase, terms: vocabulary.filter(term => term.phrases.includes(phrase)), start, end })
      // Keep offsets into the original query so connectors survive phrase matching.
      rest = rest.slice(0, start) + ' '.repeat(phrase.length) + rest.slice(end)
    }
  }

  const groups: Recognised[][] = []
  let previousEnd = 0
  for (const part of recognised.sort((a, b) => a.start - b.start)) {
    if (groups.length && isOrConnector(text.slice(previousEnd, part.start))) {
      groups[groups.length - 1].push(part)
    } else {
      groups.push([part])
    }
    previousEnd = part.end
  }
  if (groups.length === 0) return { groups, rest: withoutFiller(text), isNegated: false }
  return { groups, rest: withoutFiller(collapseWhitespace(rest.replace(NEGATION, ' '))), isNegated: hasNegation(text, rest) }
}

const labelsOf = (terms: SearchTerm[]) => unique(terms.map(term => term.label)).join(' and ')

const describe = ({ groups, rest }: ParsedSearch) => {
  const amenities: string[] = []
  const places: string[] = []
  const mixed: string[] = []
  for (const group of groups) {
    const terms = group.flatMap(part => part.terms)
    const alternatives = unique(group.map(part => labelsOf(part.terms))).join(' or ')
    if (terms.every(term => term.kind === 'amenity')) amenities.push(alternatives)
    else if (terms.every(term => term.kind === 'place')) places.push(alternatives)
    else mixed.push(`(${group.map(({ terms }) => `${terms[0].kind === 'amenity' ? 'with' : 'in'} ${labelsOf(terms)}`).join(' or ')})`)
  }

  return [
    rest ? `“${rest}” shops` : 'Shops',
    amenities.length > 0 && `with ${unique(amenities).join(' and ')}`,
    places.length > 0 && `in ${unique(places).join(' and ')}`,
    ...mixed,
  ]
    .filter(Boolean)
    .join(' ')
}

const businessNames = ({ properties: { company, roaster } }: TShop) =>
  [company?.name, roaster?.inHouse ? roaster.name : undefined].filter(Boolean).join(' ')

const textMatcher = (text: string) => {
  const matches = createShopFilter(text)
  return (shop: TShop) => matches(shop.properties.name, shop.properties.neighborhood, businessNames(shop))
}

const satisfiesTerm = ({ properties }: TShop, term: SearchTerm) =>
  term.kind === 'place'
    ? term.neighborhoods.includes(properties.neighborhood)
    : term.anyOf.some(key => properties.amenities?.includes(key))

const nameMatcher = (phrase: string) => {
  const regex = phraseRegex(phrase)
  return (shop: TShop) => regex.test(cleanQuery(shop.properties.name))
}

const nameContains = (shop: TShop, phrase: string) => nameMatcher(phrase)(shop)

const satisfies = (shop: TShop, { phrase, terms }: Recognised) =>
  nameContains(shop, phrase) || terms.every(term => satisfiesTerm(shop, term))

const parsedMatcher = ({ groups, rest }: ParsedSearch) => {
  const matchesRest = textMatcher(rest)
  return (shop: TShop) => groups.every(group => group.some(part => satisfies(shop, part))) && matchesRest(shop)
}

const isInPlace = ({ properties: { neighborhood } }: TShop, names: Set<string>) =>
  [neighborhood, areaForNeighborhood(neighborhood)].some(name => names.has(withoutSpaces(name)))

const isGenericSearch = (query: string) => /\b(coffee|cafes?|shops?|places?|spots)\b/.test(cleanQuery(query))

export const mentionsNearMe = (query: string) => /\bnear me\b/.test(cleanQuery(query))

export const isNearMeSearch = (query: string) => mentionsNearMe(query) && !withoutFiller(cleanQuery(query))

const findByMeaning = (shops: TShop[], query: string, parsed: ParsedSearch) => {
  const literalMatcher = parsed.groups.length > 0 ? nameMatcher : textMatcher
  const named = shops.filter(literalMatcher(cleanQuery(query)))
  if (parsed.groups.length === 0 && named.length > 0) {
    const names = new Set(placeNames(parsed.rest).map(withoutSpaces))
    return shops.filter(shop => named.includes(shop) || isInPlace(shop, names))
  }
  if (parsed.isNegated) return named
  if (parsed.groups.length === 0 && !parsed.rest) return isGenericSearch(query) ? shops : []
  const matches = parsedMatcher(parsed)
  return shops.filter(shop => named.includes(shop) || matches(shop))
}

const isNameOnlyMatch = (shop: TShop, { phrase, terms }: Recognised) =>
  nameContains(shop, phrase) && !terms.every(term => satisfiesTerm(shop, term))

const isNameSearch = (found: TShop[], recognised: Recognised[]) =>
  found.length > 0 && found.every(shop => recognised.some(({ phrase }) => nameContains(shop, phrase)))

const isNaturalSearch = (found: TShop[], query: string, { groups, rest, isNegated }: ParsedSearch) => {
  const recognised = groups.flat()
  if (isNegated) return true
  if (recognised.length === 0) return !rest && isGenericSearch(query)
  const mentionsAmenity = recognised.some(({ terms }) => terms.some(({ kind }) => kind === 'amenity'))
  return mentionsAmenity && (!rest || found.length > 0) && !isNameSearch(found, recognised)
}

const explain = (found: TShop[], parsed: ParsedSearch) => {
  const recognised = parsed.groups.flat()
  if (recognised.length === 0 || parsed.isNegated || isNameSearch(found, recognised)) return null
  const inNames = unique(recognised.filter(part => found.some(shop => isNameOnlyMatch(shop, part))).map(part => part.phrase))
  return [describe(parsed), ...inNames.map(phrase => `or with “${phrase}” in the name`)].join(', ')
}

const MIN_SPACELESS_LENGTH = 6

const findIgnoringSpaces = (shops: TShop[], query: string) => {
  const squashed = withoutSpaces(query)
  if (squashed.length < MIN_SPACELESS_LENGTH) return []
  return shops.filter(({ properties }) =>
    [properties.name, properties.neighborhood].some(text => withoutSpaces(text).includes(squashed)),
  )
}

const editDistance = (a: string, b: string) => {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) rows[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
        swapped ? rows[i - 2][j - 2] + 1 : Infinity,
      )
    }
  }
  return rows[a.length][b.length]
}

const allowedTypos = (word: string) => {
  if (word.length < 5) return 0
  return word.length < 8 ? 1 : 2
}

const knownWords = (shops: TShop[]) => {
  const names = shops.flatMap(({ properties }) => [properties.name, properties.neighborhood])
  return new Set([...names, ...PHRASES].flatMap(text => cleanQuery(text).split(' ')))
}

const correctWord = (word: string, known: Set<string>) => {
  const limit = allowedTypos(word)
  if (limit === 0 || known.has(word) || FILLER_WORDS.has(word)) return word
  const candidates = Array.from(known)
    .filter(other => other[0] === word[0] && Math.abs(other.length - word.length) <= limit)
    .map(other => ({ other, distance: editDistance(word, other) }))
    .filter(({ distance }) => distance <= limit)
    .sort((a, b) => a.distance - b.distance)
  return candidates[0]?.other ?? word
}

const correctTypos = (shops: TShop[], query: string) => {
  const known = knownWords(shops)
  return cleanQuery(query)
    .split(' ')
    .map(word => correctWord(word, known))
    .join(' ')
}

type SearchResult = { shops: TShop[]; note: string | null; isNatural: boolean }

const searchByMeaning = (shops: TShop[], query: string): SearchResult => {
  const parsed = parseSearch(query, shops)
  const found = findByMeaning(shops, query, parsed)
  return { shops: found, note: explain(found, parsed), isNatural: isNaturalSearch(found, query, parsed) }
}

const searchCorrected = (shops: TShop[], query: string): SearchResult | null => {
  const corrected = correctTypos(shops, query)
  if (corrected === cleanQuery(query)) return null
  const result = searchByMeaning(shops, corrected)
  return result.shops.length > 0 ? { ...result, note: `Showing results for “${corrected}”` } : null
}

const runSearch = (shops: TShop[], query: string): SearchResult => {
  if (!cleanQuery(query)) return { shops, note: null, isNatural: false }
  if (isNearMeSearch(query)) return { shops: [], note: null, isNatural: false }
  const result = searchByMeaning(shops, query)
  if (result.shops.length > 0) return result
  const spaceless = findIgnoringSpaces(shops, query)
  if (spaceless.length > 0) return { shops: spaceless, note: null, isNatural: false }
  return searchCorrected(shops, query) ?? result
}

let latest: { shops: TShop[]; query: string; result: SearchResult } | null = null

export const searchShops = (shops: TShop[], query: string): SearchResult => {
  if (latest?.shops !== shops || latest.query !== query) latest = { shops, query, result: runSearch(shops, query) }
  return latest.result
}
