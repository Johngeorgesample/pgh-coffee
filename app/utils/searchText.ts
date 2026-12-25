import type { TShop } from '@/types/shop-types'
import { collapseWhitespace, doesShopMatchFilter, normalizeSearchText, phraseRegex, rememberByText } from '@/app/utils/utils'

export const NEGATIONS = ['no', 'not', 'without', 'except', 'excluding', 'besides', 'isnt', "isn't"]

export const DAY = '(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:days?)?|weds'
const HYPHENATED_DAYS = new RegExp(`(?<![a-z])(${DAY})\\s*[-–—]\\s*(${DAY})(?![a-z])`, 'gi')

export const cleanQuery = (query: string) =>
  collapseWhitespace(
    normalizeSearchText(query.replace(HYPHENATED_DAYS, '$1 to $2'))
      .replace(/(?<![a-z0-9])w\/o(?![a-z0-9])/g, 'without')
      .replace(/[,/?!;()"“”§]/g, ' ')
      .replace(/:(?!\d)/g, ' '),
  )

export const withoutSpaces = (text: string) => cleanQuery(text).replace(/[^a-z0-9]/g, '')

const singular = (word: string) => word.replace(/ies$/, 'y').replace(/([^s])s$/, '$1')

const anyNumber = rememberByText((phrase: string) => {
  const stem = singular(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const forms = stem.endsWith('y') ? `${stem.slice(0, -1)}(?:y|ies)` : `${stem}(?:s|es)?`
  return new RegExp(`(?<![a-z0-9])${forms}(?![a-z0-9])`)
})

const cleanedDescriptions = new WeakMap<TShop, string>()
const cleanedNames = rememberByText(cleanQuery)

const descriptionOf = (shop: TShop) => {
  const cached = cleanedDescriptions.get(shop)
  if (cached !== undefined) return cached
  const text = cleanQuery(shop.properties.description ?? '')
  cleanedDescriptions.set(shop, text)
  return text
}

export const describesItselfAs = (shop: TShop, phrase: string) => anyNumber(phrase).test(descriptionOf(shop))

export const mentions = (shop: TShop, phrase: string) =>
  anyNumber(phrase).test(cleanedNames(shop.properties.name)) || describesItselfAs(shop, phrase)

export const nameContains = (shop: TShop, phrase: string) =>
  phraseRegex(phrase).test(cleanedNames(shop.properties.name))

const businessNames = ({ properties: { company, roaster } }: TShop) =>
  [company?.name, roaster?.inHouse ? roaster.name : undefined].filter(Boolean).join(' ')

export const matchesText = (shop: TShop, text: string) =>
  doesShopMatchFilter(shop.properties.name, shop.properties.neighborhood, text, businessNames(shop))
