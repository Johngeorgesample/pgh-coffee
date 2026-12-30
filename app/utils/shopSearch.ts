import type { TShop } from '@/types/shop-types'
import { describeSearch, isNameSearch } from '@/app/utils/searchDescription'
import { HOURS_WORDS } from '@/app/utils/searchHours'
import { entriesFor, isFiller, parseSearch, simplify, type ParsedSearch, type Token } from '@/app/utils/searchParser'
import { correctWord } from '@/app/utils/searchSpelling'
import { cleanQuery, describesItselfAs, matchesText, nameContains, NEGATIONS, withoutSpaces } from '@/app/utils/searchText'
import type { ShopHours, TermKind } from '@/app/utils/searchVocabulary'

export type SearchResult = { shops: TShop[]; note: string | null; isNatural: boolean; isAboutHours: boolean; isWaitingForHours: boolean }
type Outcome = { shops: TShop[]; note: string | null; corrected?: string; couldBePlace?: boolean; isFullName?: boolean }
type Context = { shops: TShop[]; hours: ShopHours }

const isKind = (group: Token[], kind: TermKind) => group.every(token => token.terms.every(term => term.kind === kind))

const canBeRuledOut = (token: Token) => token.terms.every(({ kind }) => kind === 'place' || kind === 'street' || kind === 'hours')

const satisfies = (shop: TShop, token: Token, hours: ShopHours) => {
  if (token.isNegated) return token.terms.some(term => term.rulesOut?.(shop, hours) ?? !term.matches(shop, hours))
  return token.terms.every(term => term.matches(shop, hours)) || nameContains(shop, token.phrase)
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

const ruledOutNames = (rest: string[]) => rest.includes('no') && rest.length > 1

const fitsNames = (shop: TShop, rest: string[]) => !ruledOutNames(rest) && matchesText(shop, rest.join(' '))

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
  const found = findGroups(context, groups, shop => fitsNames(shop, rest))
  return { shops: found, note: describeSearch(found, { groups, rest }, context.hours) }
}

const NO_SHOPS: TShop[] = []

export const mentionsNearMe = (query: string) => /\bnear me\b/.test(cleanQuery(query))

export const isNearMeSearch = (query: string) => {
  const { groups, rest } = parseSearch(query, NO_SHOPS)
  return mentionsNearMe(query) && groups.length === 0 && rest.length === 0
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

const DIRECTION = /^(?:[nsew]|north|south|east|west)$/

const findIgnoringUnknownWords = (context: Context, { groups, rest }: ParsedSearch): Outcome => {
  const isKnown = (word: string) => word === 'no' || DIRECTION.test(word) || context.shops.some(shop => matchesText(shop, word))
  const known = rest.filter(isKnown)
  const unknown = rest.filter(word => !isKnown(word))
  if (groups.length === 0 || unknown.length === 0 || rest.includes('no')) return { shops: [], note: null }
  const { shops, note } = findParsed(context, { groups, rest: known })
  return { shops, note: `${note ?? 'Closest matches'}, ignoring “${unknown.join(' ')}”`, couldBePlace: true }
}

const findAsTyped = (context: Context, query: string): Outcome => {
  const parsed = parseSearch(query, context.shops)
  const strategies =
    parsed.groups.length > 0
      ? [() => findParsed(context, parsed), () => findInDescriptions(context, parsed)]
      : [
          () => findByName(context, query),
          () => findEverything(context, query, parsed),
          () => (ruledOutNames(parsed.rest) ? { shops: [], note: null } : findByName(context, parsed.rest.join(' ') || query)),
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
  return new Set([...names, ...phrases, ...HOURS_WORDS].flatMap(text => cleanQuery(text).split(' ')))
}

const correctTypos = ({ shops }: Context, query: string) => {
  const known = knownWords(shops)
  const isRealWord = (word: string) => isFiller(word) || shops.some(shop => describesItselfAs(shop, word))
  return simplify(cleanQuery(query))
    .split(' ')
    .map(word => (isRealWord(word) ? word : correctWord(word, known)))
    .join(' ')
}

const findCorrected = (context: Context, query: string): Outcome => {
  const corrected = correctTypos(context, query)
  if (corrected === simplify(cleanQuery(query))) return { shops: [], note: null }
  const { shops } = findAsTyped(context, corrected)
  return shops.length > 0 ? { shops, note: `Showing results for “${corrected}”`, corrected } : { shops, note: null }
}

const hasExclusion = (side: string) => simplify(side).split(' ').some(word => NEGATIONS.includes(word))

const findEither = (context: Context, sides: string[]): Outcome => {
  const outcomes = sides.map(side => runSearch(context, side))
  const isEmptyExclusion = ({ shops }: Outcome, index: number) => shops.length === 0 && hasExclusion(sides[index])
  if (outcomes.slice(0, -1).some(isEmptyExclusion)) return { shops: [], note: null }
  const found = new Set(outcomes.flatMap(({ shops }) => shops))
  return { shops: context.shops.filter(shop => found.has(shop)), note: `Shops matching ${sides.map(side => `“${side}”`).join(' or ')}` }
}

const unanswerableTokens = ({ groups }: ParsedSearch) =>
  groups.flat().filter(token => token.isNegated && !canBeRuledOut(token))

const unanswerable = (tokens: Token[]): Outcome => ({
  shops: [],
  note: `Listings don’t say when a shop has no ${tokens.map(({ phrase }) => phrase).join(' or ')}`,
})

const isStreetAddress = (query: string, { groups }: ParsedSearch) => {
  const [number, ...words] = query.split(' ')
  const phrases = groups.flat().filter(token => isKind([token], 'street')).map(({ phrase }) => phrase)
  const isZip = groups.flat().some(({ phrase }) => phrase === number)
  const startsWithStreet = [words, DIRECTION.test(words[0]) ? words.slice(1) : words].some(street =>
    phrases.some(phrase => street.join(' ').startsWith(phrase)),
  )
  return /^\d+$/.test(number) && !isZip && startsWithStreet
}

const CLOSING_WORDS = ['closed', 'closes', 'closing']

const asksAboutClosing = ({ rest }: ParsedSearch) => rest.some(word => CLOSING_WORDS.includes(word))

const suggestClosingSearch: Outcome = { shops: [], note: 'Try “closed on Mondays” or “closes by 3 PM”' }

const findNamesakes = ({ shops }: Context, cleaned: string) => {
  const spellsOut = (shop: TShop) => ` ${cleanQuery(shop.properties.name)}`.includes(` ${cleaned}`)
  return shops.filter(shop => (hasExclusion(cleaned) ? spellsOut(shop) : matchesText(shop, cleaned)))
}

const isOnlyLocations = (groups: Token[][]) => groups.every(group => isKind(group, 'place') || isKind(group, 'street'))

const isFullName = (namesakes: TShop[], cleaned: string, { groups }: ParsedSearch) => {
  const isAreaSearch = groups.length > 0 && isOnlyLocations(groups)
  const squashed = withoutSpaces(cleaned)
  return cleaned.includes(' ') && !isAreaSearch && namesakes.some(({ properties }) => withoutSpaces(properties.name) === squashed)
}

const includeNamesakes = ({ shops }: Context, outcome: Outcome, namesakes: TShop[], cleaned: string): Outcome => {
  if (outcome.shops.length === 0) return { shops: namesakes, note: null, couldBePlace: true }
  const found = new Set([...outcome.shops, ...namesakes])
  if (found.size === outcome.shops.length) return outcome
  const note = outcome.note && `${outcome.note}, or matching “${cleaned}”`
  return { ...outcome, shops: shops.filter(shop => found.has(shop)), note }
}

const refusalFor = (parsed: ParsedSearch) => {
  const negated = unanswerableTokens(parsed)
  if (negated.length > 0) return unanswerable(negated)
  return asksAboutClosing(parsed) ? suggestClosingSearch : null
}

const interpret = (context: Context, cleaned: string, parsed: ParsedSearch, guesses: (() => Outcome)[]): Outcome => {
  const sides = cleaned.split(/\s+or\s+/)
  const either = parsed.hasNameChoice && sides.length > 1 ? findEither(context, sides) : null
  if (either && either.shops.length > 0) return either
  return refusalFor(parsed) ?? firstWithShops([() => findAsTyped(context, cleaned), ...guesses])
}

function runSearch(context: Context, query: string): Outcome {
  const cleaned = cleanQuery(query)
  if (!cleaned) return { shops: context.shops, note: null }
  if (isNearMeSearch(cleaned)) return { shops: [], note: null }
  const parsed = parseSearch(cleaned, context.shops)
  if (isStreetAddress(cleaned, parsed)) return findByName(context, cleaned)
  const namesakes = findNamesakes(context, cleaned)
  if (isFullName(namesakes, cleaned, parsed)) return { shops: namesakes, note: null, couldBePlace: true, isFullName: true }
  if (namesakes.length > 0) return includeNamesakes(context, interpret(context, cleaned, parsed, []), namesakes, cleaned)
  return interpret(context, cleaned, parsed, [
    () => findCorrected(context, cleaned),
    () => findIgnoringUnknownWords(context, parsed),
  ])
}

const needsHours = (shops: TShop[], query: string) =>
  parseSearch(query, shops).groups.flat().some(token => token.terms.some(({ kind }) => kind === 'hours'))

const isNaturalSearch = (allShops: TShop[], found: TShop[], query: string) => {
  const { groups, rest, hasNameChoice } = parseSearch(query, allShops)
  const tokens = groups.flat()
  const isFullyRead = rest.length === 0 || found.length > 0
  if (tokens.some(({ isNegated }) => isNegated) || ruledOutNames(rest)) return true
  if (hasNameChoice || groups.some(group => group.length > 1)) return isFullyRead
  if (tokens.length === 0) return rest.length === 0 && isGenericSearch(query)
  return !isOnlyLocations(groups) && isFullyRead && !isNameSearch(found, groups)
}

type Search = { shops: TShop[]; query: string; hours: ShopHours | null; minute: number }

let latest: (Search & { result: SearchResult }) | null = null

const search = ({ shops, query, hours }: Search): SearchResult => {
  const { corrected, couldBePlace, isFullName, ...outcome } = runSearch({ shops, hours: hours ?? {} }, query)
  const isAboutHours =
    !isFullName &&
    (needsHours(shops, query) || (outcome.shops.length === 0 && needsHours(shops, correctTypos({ shops, hours: {} }, query))))
  if (isAboutHours && !hours) {
    const namesakes = findNamesakes({ shops, hours: {} }, cleanQuery(query))
    return { shops: namesakes, note: null, isNatural: true, isAboutHours, isWaitingForHours: true }
  }
  const isNatural = !couldBePlace && (isAboutHours || isNaturalSearch(shops, outcome.shops, corrected ?? query))
  return { ...outcome, isNatural, isAboutHours, isWaitingForHours: false }
}

export const searchShops = (shops: TShop[], query: string, hours: ShopHours | null = null): SearchResult => {
  const next = { shops, query, hours, minute: Math.floor(Date.now() / 60_000) }
  const isSame = latest !== null && (Object.keys(next) as (keyof Search)[]).every(key => latest?.[key] === next[key])
  if (!latest || !isSame) latest = { ...next, result: search(next) }
  return latest.result
}
