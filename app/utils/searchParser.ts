import type { TShop } from '@/types/shop-types'
import { extractHours, type HoursMatch } from '@/app/utils/searchHours'
import { cleanQuery, NEGATIONS } from '@/app/utils/searchText'
import { termsFor, type SearchTerm, type ShopHours } from '@/app/utils/searchVocabulary'
import { phraseRegex } from '@/app/utils/utils'

export type Token = { phrase: string; terms: SearchTerm[]; isNegated: boolean }
export type ParsedSearch = { groups: Token[][]; rest: string[]; hasNameChoice?: boolean }
type Entry = { phrase: string; regex: RegExp; terms: SearchTerm[] }

const FILLER_WORDS = new Set(
  ('a about all allow allowed also am an and any anywhere are area around at be best by cafe cafes can coffee could cute day do does ' +
    'easy find for free friendly from get go going good got grab great has have hours i id im in is it its kind lets like ' +
    'local looking me meet more most my near nearby need nice of offer offers on open or our pa pgh pittsburgh place places please ' +
    'public really recommend recommendations sell selling sells serve serves serving shop shops show sit some someplace ' +
    'something somewhere spots whos morning mornings afternoon afternoons between that thats the their them there these they this to today top township try up us ' +
    'w want we what whats when where which who will with within would you your').split(' '),
)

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

const hoursToken = ({ phrase, label, isNegated, matches, rulesOut }: HoursMatch): Token => {
  const rowsFor = (shop: TShop, hours: ShopHours) => hours[shop.properties.uuid] ?? []
  const term: SearchTerm = {
    kind: 'hours',
    label,
    phrases: [phrase],
    matches: (shop, hours) => matches(rowsFor(shop, hours)),
    rulesOut: (shop, hours) => rulesOut(rowsFor(shop, hours)),
  }
  return { phrase, terms: [term], isNegated }
}

const SUBJECTS = new Set(['coffee', 'cafe', 'cafes', 'shop', 'shops', 'place', 'places'])

const isLocation = (token: Token) => token.terms.every(({ kind }) => kind === 'place' || kind === 'street')

const isSameKind = (a: Token, b: Token) => (isLocation(a) ? isLocation(b) : a.terms[0].kind === b.terms[0].kind)

const groupTokens = (words: string[], tokens: Token[]): ParsedSearch => {
  const groups: Token[][] = []
  const rest: string[] = []
  let isNegated = false
  let isAlternative = false
  let isAfterName = false
  let hasNameChoice = false
  const addToken = (token: Token) => {
    const previous = groups[groups.length - 1]?.slice(-1)[0]
    const alsoRuledOut = isAlternative && previous?.isNegated && isSameKind(previous, token)
    const added = { ...token, isNegated: alsoRuledOut || token.isNegated !== isNegated }
    if (isAlternative && previous && !alsoRuledOut) groups[groups.length - 1].push(added)
    else groups.push([added])
  }
  for (const word of words) {
    const index = word.match(PLACEHOLDER)?.[1]
    if (index !== undefined) {
      addToken(tokens[Number(index)])
      isNegated = isAlternative = isAfterName = false
    } else if (NEGATIONS.includes(word)) {
      isNegated = true
    } else if (word === 'or') {
      isAlternative = true
      hasNameChoice ||= isAfterName
    } else if (SUBJECTS.has(word)) {
      isNegated = false
    } else if (!isFiller(word)) {
      rest.push(...(isNegated ? ['no', word] : [word]))
      hasNameChoice ||= isAlternative
      isNegated = isAlternative = false
      isAfterName = true
    }
  }
  const isUnfinished = groups.length > 0 && NEGATIONS.includes(words[words.length - 1])
  return { groups, rest: isNegated && !isUnfinished ? [...rest, 'no'] : rest, hasNameChoice }
}

export const simplify = (text: string) =>
  text
    .replace(/(?<![a-z])outside of(?![a-z])/g, 'not')
    .replace(/(?<![a-z])(?:do|does|is|are|has|have)(?:n'?t| not)(?: (?:have|has|offer|serve|sell))?(?![a-z])/g, 'no')
    .replace(/(?<![a-z])(no|not|without) (?:a|an|any) /g, '$1 ')
    .replace(/(?<![a-z])(a|good|nice|great|best|cute|cozy|study|work) spot(?! of)(?![a-z])/g, '$1')
    .replace(/(?<![a-z])spot (?=(?:for|to|with|near|in) )/g, '')

export const parseSearch = (query: string, shops: TShop[]): ParsedSearch => {
  const { text, matches } = extractHours(simplify(cleanQuery(query)))
  const tokens = matches.map(hoursToken)
  const withTokens = replacePhrases(text, entriesFor(shops), tokens)
  return groupTokens(withTokens.split(' ').filter(Boolean), tokens)
}
