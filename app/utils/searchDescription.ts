import type { TShop } from '@/types/shop-types'
import type { ParsedSearch, Token } from '@/app/utils/searchParser'
import { nameContains } from '@/app/utils/searchText'
import type { ShopHours, TermKind } from '@/app/utils/searchVocabulary'

const PREFIXES: [TermKind, string, string][] = [
  ['amenity', 'with', ' and '],
  ['mention', 'that mention', ' and '],
  ['roaster', 'serving', ' and '],
  ['hours', 'open', ' and '],
  ['street', 'on', ' or '],
  ['place', 'in', ' or '],
]

const unique = (labels: string[]) => Array.from(new Set(labels))

const kindOf = (group: Token[]) => group[0].terms[0].kind

const labelOf = (group: Token[]) =>
  unique(group.map(token => unique(token.terms.map(({ label }) => label)).join(' and '))).join(' or ')

const clauses = (groups: Token[][], mentioned: string[]) =>
  PREFIXES.flatMap(([kind, prefix, joiner]) => {
    const labels = groups.filter(group => kindOf(group) === kind && !group[0].isNegated).map(labelOf)
    if (kind === 'mention') labels.push(...mentioned)
    return labels.length > 0 ? [`${prefix} ${unique(labels).join(joiner)}`] : []
  })

const exclusions = (groups: Token[][]) =>
  groups
    .filter(group => group[0].isNegated)
    .map(group => (kindOf(group) === 'hours' ? `not open ${labelOf(group)}` : `outside ${labelOf(group)}`))

const nameOnlyClauses = (found: TShop[], groups: Token[][], hours: ShopHours) =>
  groups
    .flat()
    .filter(token => !token.isNegated)
    .filter(token => found.some(shop => nameContains(shop, token.phrase) && !token.terms.every(term => term.matches(shop, hours))))
    .map(({ phrase }) => `or with “${phrase}” in the name`)

const isPlainNeighborhood = ({ groups, rest }: ParsedSearch) => {
  const [token, ...others] = groups.flat()
  if (others.length > 0 || rest.length > 0 || !token || token.isNegated) return false
  const [{ kind, label }] = token.terms
  return kind === 'place' && token.phrase === label.toLowerCase()
}

const isNameSearch = (found: TShop[], groups: Token[][]) =>
  found.length > 0 && found.every(shop => groups.flat().some(({ phrase }) => nameContains(shop, phrase)))

export const describeSearch = (
  found: TShop[],
  parsed: ParsedSearch,
  hours: ShopHours,
  { isFromDescriptions = false } = {},
) => {
  const { groups, rest } = parsed
  if (groups.length === 0 && (!isFromDescriptions || found.length === 0)) return null
  const quoted = rest.length > 0 ? `“${rest.join(' ')}”` : null
  const inNames = nameOnlyClauses(found, groups, hours)
  if (isNameSearch(found, groups) || (isPlainNeighborhood(parsed) && inNames.length === 0)) return null
  const sentence = [
    quoted && !isFromDescriptions ? `${quoted} shops` : 'Shops',
    ...clauses(groups, quoted && isFromDescriptions ? [quoted] : []),
    ...exclusions(groups),
  ].join(' ')
  return [sentence, ...inNames].join(', ')
}
