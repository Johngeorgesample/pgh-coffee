import type { TShop } from '@/types/shop-types'
import { extractHours } from '@/app/utils/searchHours'
import { cleanQuery } from '@/app/utils/searchText'
import { termsFor, type SearchTerm } from '@/app/utils/searchVocabulary'
import { phraseRegex } from '@/app/utils/utils'

export type Token = { phrase: string; terms: SearchTerm[]; isNegated: boolean }
export type ParsedSearch = { groups: Token[][]; rest: string[] }
type Entry = { phrase: string; regex: RegExp; terms: SearchTerm[] }

const FILLER_WORDS = new Set(
  ('a about all allow allowed also am an and any anywhere are area around at be best by cafe cafes can coffee could cute day do does ' +
    'easy find for free friendly from get go going good got grab great has have hours i id im in is it its kind lets like ' +
    'local looking me meet more most my near nearby need nice of offer offers on open or our pa pgh pittsburgh place places please ' +
    'public really recommend recommendations sell selling sells serve serves serving shop shops show sit some someplace ' +
    'something somewhere spots whos morning mornings afternoon afternoons between that thats the their them there these they this to today top township try up us ' +
    'w want we what whats when where which who will with within would you your').split(' '),
)

const NEGATIONS = new Set(['no', 'not', 'without', 'except', 'excluding', 'besides', 'isnt', "isn't"])

const PLACEHOLDER = /^§(\d+)$/

const buildEntries = (shops: TShop[]): Entry[] => {
  const byPhrase = new Map<string, SearchTerm[]>()
  for (const term of termsFor(shops)) {
    for (const phrase of term.phrases) byPhrase.set(phrase, [...(byPhrase.get(phrase) ?? []), term])
  }
  return Array.from(byPhrase, ([phrase, terms]) => ({ phrase, terms, regex: phraseRegex(phrase) })).sort(
    (a, b) => b.phrase.length - a.phrase.length,
  )
}

const entryCache = new WeakMap<TShop[], Entry[]>()

export const entriesFor = (shops: TShop[]) => {
  const cached = entryCache.get(shops)
  if (cached) return cached
  const entries = buildEntries(shops)
  entryCache.set(shops, entries)
  return entries
}

export const isFiller = (word: string) =>
  FILLER_WORDS.has(word.replace(/'/g, '')) || word === "'s" || !/[a-z0-9]/.test(word)

const joinSameNames = (terms: SearchTerm[]) => {
  const locations = terms.filter(({ kind }) => kind === 'place' || kind === 'street')
  if (locations.length < 2) return terms
  const matches: SearchTerm['matches'] = (...args) => locations.some(term => term.matches(...args))
  return [...terms.filter(term => !locations.includes(term)), { ...locations[0], matches }]
}

const replacePhrases = (text: string, entries: Entry[], tokens: Token[]) => {
  let rest = text
  for (const { phrase, terms, regex } of entries) {
    if (!regex.test(rest)) continue
    rest = rest.replace(regex, ` §${tokens.length} `)
    while (regex.test(rest)) rest = rest.replace(regex, ' ')
    tokens.push({ phrase, terms: joinSameNames(terms), isNegated: false })
  }
  return rest
}

const hoursToken = (text: string, tokens: Token[]) => {
  const { rest, match } = extractHours(text)
  if (!match) return text
  const { label, phrases, matches } = match
  const term: SearchTerm = {
    kind: 'hours',
    label,
    phrases,
    matches: (shop, hours) => matches(hours[shop.properties.uuid] ?? []),
  }
  tokens.push({ phrase: phrases.join(' '), terms: [term], isNegated: /(?<![a-z])not(?![a-z])\s*$/.test(rest) })
  return `${rest.replace(/(?<![a-z])not\s*$/, '')} §0`
}

const DIRECTIONS = new Set(['north', 'south', 'east', 'west', 'n', 's', 'e', 'w'])
const SUBJECTS = new Set(['coffee', 'cafe', 'cafes', 'shop', 'shops', 'place', 'places'])

const groupTokens = (words: string[], tokens: Token[]): ParsedSearch => {
  const groups: Token[][] = []
  const rest: string[] = []
  let isNegated = false
  let isAlternative = false
  for (const word of words) {
    const index = word.match(PLACEHOLDER)?.[1]
    if (index !== undefined) {
      const token = { ...tokens[Number(index)] }
      token.isNegated ||= isNegated
      if (token.terms[0].kind === 'street' && DIRECTIONS.has(rest[rest.length - 1])) rest.pop()
      if (isAlternative && groups.length > 0) groups[groups.length - 1].push(token)
      else groups.push([token])
      isNegated = isAlternative = false
    } else if (NEGATIONS.has(word)) {
      isNegated = true
    } else if (word === 'or') {
      isAlternative = true
    } else if (SUBJECTS.has(word)) {
      isNegated = false
    } else if (!isFiller(word)) {
      rest.push(...(isNegated ? ['no', word] : [word]))
      isNegated = isAlternative = false
    }
  }
  return { groups, rest: isNegated ? [...rest, 'no'] : rest }
}

const simplify = (text: string) =>
  text
    .replace(/(?<![a-z])outside of(?![a-z])/g, 'not')
    .replace(/(?<![a-z])(a|good|nice|great|best|cute|cozy|study|work) spot(?! of)(?![a-z])/g, '$1')
    .replace(/(?<![a-z])spot (?=(?:for|to|with|near|in) )/g, '')

export const parseSearch = (query: string, shops: TShop[]): ParsedSearch => {
  const tokens: Token[] = []
  const withHours = hoursToken(simplify(cleanQuery(query)), tokens)
  const text = replacePhrases(withHours, entriesFor(shops), tokens)
  return groupTokens(text.split(' ').filter(Boolean), tokens)
}

export const asksAboutHours = (query: string) => extractHours(cleanQuery(query)).match !== null
