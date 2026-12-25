import type { TShop } from '@/types/shop-types'
import { describeSearch } from '@/app/utils/searchDescription'
import { entriesFor, isFiller, parseSearch, type ParsedSearch, type Token } from '@/app/utils/searchParser'
import { correctWord } from '@/app/utils/searchSpelling'
import { cleanQuery, describesItselfAs, matchesText, nameContains, withoutSpaces } from '@/app/utils/searchText'
import type { ShopHours, TermKind } from '@/app/utils/searchVocabulary'

export type SearchResult = { shops: TShop[]; note: string | null; isWaitingForHours: boolean }
type Outcome = { shops: TShop[]; note: string | null }
type Context = { shops: TShop[]; hours: ShopHours }

const isKind = (group: Token[], kind: TermKind) => group.every(token => token.terms.every(term => term.kind === kind))

const canBeRuledOut = (token: Token) => token.terms.every(({ kind }) => kind === 'place' || kind === 'street' || kind === 'hours')

const satisfies = (shop: TShop, token: Token, hours: ShopHours) => {
  const fits = token.terms.every(term => term.matches(shop, hours))
  return token.isNegated ? !fits : fits || nameContains(shop, token.phrase)
}

const inEveryGroup = (shop: TShop, groups: Token[][], hours: ShopHours) =>
  groups.every(group => group.some(token => satisfies(shop, token, hours)))

const withPlacesAsAlternatives = (groups: Token[][]) => {
  const isPlainPlace = (group: Token[]) => isKind(group, 'place') && group.every(token => !token.isNegated)
  const places = groups.filter(isPlainPlace)
  return places.length < 2 ? groups : [...groups.filter(group => !isPlainPlace(group)), places.flat()]
}

const findGroups = ({ shops, hours }: Context, groups: Token[][], fitsRest: (shop: TShop) => boolean) => {
  const candidates = shops.filter(fitsRest)
  const found = candidates.filter(shop => inEveryGroup(shop, groups, hours))
  if (found.length > 0) return found
  const merged = withPlacesAsAlternatives(groups)
  return merged === groups ? [] : candidates.filter(shop => inEveryGroup(shop, merged, hours))
}

const findByName = ({ shops }: Context, query: string): Outcome => ({
  shops: shops.filter(shop => matchesText(shop, cleanQuery(query))),
  note: null,
})

const isGenericSearch = (query: string) => /\b(coffee|cafes?|shops?|places?|spots)\b/.test(cleanQuery(query))

const findEverything = ({ shops }: Context, query: string, { rest }: ParsedSearch): Outcome => ({
  shops: rest.length === 0 && isGenericSearch(query) ? shops : [],
  note: null,
})

const findParsed = (context: Context, { groups, rest }: ParsedSearch): Outcome => {
  const found = findGroups(context, groups, shop => matchesText(shop, rest.join(' ')))
  return { shops: found, note: describeSearch(found, { groups, rest }, context.hours) }
}

const MIN_SPACELESS_LENGTH = 6

const findIgnoringSpaces = ({ shops }: Context, query: string): Outcome => {
  const squashed = withoutSpaces(query)
  const fits = (text: string) => withoutSpaces(text).includes(squashed)
  return {
    shops:
      squashed.length < MIN_SPACELESS_LENGTH
        ? []
        : shops.filter(({ properties }) => fits(properties.name) || fits(properties.neighborhood)),
    note: null,
  }
}

const findInDescriptions = (context: Context, { groups, rest }: ParsedSearch): Outcome => {
  if (rest.length === 0 || rest.some(word => word === 'no' || /^\d+$/.test(word))) return { shops: [], note: null }
  const found = findGroups(context, groups, shop =>
    rest.every(word => matchesText(shop, word) || describesItselfAs(shop, word)),
  )
  return { shops: found, note: describeSearch(found, { groups, rest }, context.hours, { isFromDescriptions: true }) }
}

const findIgnoringUnknownWords = (context: Context, { groups, rest }: ParsedSearch): Outcome => {
  const isKnown = (word: string) => word === 'no' || context.shops.some(shop => matchesText(shop, word))
  const known = rest.filter(isKnown)
  const unknown = rest.filter(word => !isKnown(word))
  if (groups.length === 0 || unknown.length === 0 || rest.includes('no')) return { shops: [], note: null }
  const { shops, note } = findParsed(context, { groups, rest: known })
  return { shops, note: `${note ?? 'Closest matches'}, ignoring “${unknown.join(' ')}”` }
}

const findAsTyped = (context: Context, query: string): Outcome => {
  const parsed = parseSearch(query, context.shops)
  const strategies =
    parsed.groups.length > 0
      ? [() => findParsed(context, parsed), () => findInDescriptions(context, parsed)]
      : [
          () => findByName(context, query),
          () => findEverything(context, query, parsed),
          () => findByName(context, parsed.rest.join(' ') || query),
          () => findIgnoringSpaces(context, query),
          () => findInDescriptions(context, parsed),
        ]
  return firstWithShops(strategies)
}

const firstWithShops = (strategies: (() => Outcome)[]): Outcome => {
  let fallback: Outcome = { shops: [], note: null }
  for (const strategy of strategies) {
    const outcome = strategy()
    if (outcome.shops.length > 0) return outcome
    if (!fallback.note) fallback = outcome
  }
  return fallback
}

const knownWords = (shops: TShop[]) => {
  const names = shops.flatMap(({ properties }) => [properties.name, properties.neighborhood])
  const phrases = entriesFor(shops).map(({ phrase }) => phrase)
  return new Set([...names, ...phrases].flatMap(text => cleanQuery(text).split(' ')))
}

const correctTypos = ({ shops }: Context, query: string) => {
  const known = knownWords(shops)
  const isRealWord = (word: string) => isFiller(word) || shops.some(shop => describesItselfAs(shop, word))
  return cleanQuery(query)
    .split(' ')
    .map(word => (isRealWord(word) ? word : correctWord(word, known)))
    .join(' ')
}

const findCorrected = (context: Context, query: string): Outcome => {
  const corrected = correctTypos(context, query)
  if (corrected === cleanQuery(query)) return { shops: [], note: null }
  const { shops } = findAsTyped(context, corrected)
  return { shops, note: shops.length > 0 ? `Showing results for “${corrected}”` : null }
}

const findEither = (context: Context, sides: string[]): Outcome => {
  const outcomes = sides.map(side => runSearch(context, side))
  if (outcomes.some(({ shops }) => shops.length === 0)) return { shops: [], note: null }
  const found = new Set(outcomes.flatMap(({ shops }) => shops))
  return { shops: context.shops.filter(shop => found.has(shop)), note: `Shops matching ${sides.map(side => `“${side}”`).join(' or ')}` }
}

const unanswerableTokens = ({ groups }: ParsedSearch) =>
  groups.flat().filter(token => token.isNegated && !canBeRuledOut(token))

const unanswerable = (tokens: Token[]): Outcome => ({
  shops: [],
  note: `Listings don’t say when a shop has no ${tokens.map(({ phrase }) => phrase).join(' or ')}`,
})

const hasNamesOnBothSides = ({ groups, rest }: ParsedSearch, sides: string[]) =>
  sides.length > 1 && groups.length === 0 && rest.length > 1

const STREET_NUMBER = /^\d+\s/

const isStreetAddress = (query: string, { groups }: ParsedSearch) =>
  STREET_NUMBER.test(query) && groups.some(group => isKind(group, 'street'))

function runSearch(context: Context, query: string): Outcome {
  const cleaned = cleanQuery(query)
  if (!cleaned) return { shops: context.shops, note: null }
  const parsed = parseSearch(cleaned, context.shops)
  if (isStreetAddress(cleaned, parsed)) return findByName(context, cleaned)
  const negated = unanswerableTokens(parsed)
  if (negated.length > 0) return unanswerable(negated)
  const sides = cleaned.split(/\s+or\s+/)
  return firstWithShops([
    ...(hasNamesOnBothSides(parsed, sides) ? [() => findEither(context, sides)] : []),
    () => findAsTyped(context, cleaned),
    () => findCorrected(context, cleaned),
    () => findIgnoringUnknownWords(context, parsed),
  ])
}

const needsHours = (shops: TShop[], query: string) =>
  parseSearch(query, shops).groups.flat().some(token => token.terms.some(({ kind }) => kind === 'hours'))

type Search = { shops: TShop[]; query: string; hours: ShopHours | null; minute: number }

let latest: (Search & { result: SearchResult }) | null = null

const search = ({ shops, query, hours }: Search): SearchResult => {
  if (!hours && needsHours(shops, query)) return { shops: [], note: null, isWaitingForHours: true }
  return { ...runSearch({ shops, hours: hours ?? {} }, query), isWaitingForHours: false }
}

export const searchShops = (shops: TShop[], query: string, hours: ShopHours | null = null): SearchResult => {
  const next = { shops, query, hours, minute: Math.floor(Date.now() / 60_000) }
  const isSame = latest !== null && (Object.keys(next) as (keyof Search)[]).every(key => latest?.[key] === next[key])
  if (!latest || !isSame) latest = { ...next, result: search(next) }
  return latest.result
}
