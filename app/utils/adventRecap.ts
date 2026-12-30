import type { SavedCup } from '@/app/components/advent/TastingJournal'
import { ADVENT_LINEUP, AdventDay, adventCoffeeId } from '@/data/advent'
import type { DbShop } from '@/types/shop-types'

export type Cup = { day: AdventDay; entry: SavedCup }

export const joinLineup = (saved: SavedCup[]): Cup[] => {
  const byId = new Map(saved.map(cup => [cup.coffee_id, cup]))
  return ADVENT_LINEUP.flatMap(day => {
    const entry = byId.get(adventCoffeeId(day.day))
    return entry ? [{ day, entry }] : []
  })
}

const PALATE_NOTES = 3

const mostCommon = (values: string[]) => {
  const counts = new Map<string, { value: string; count: number }>()
  values.forEach(value => {
    const key = value.trim().toLowerCase()
    counts.set(key, { value: counts.get(key)?.value ?? value, count: (counts.get(key)?.count ?? 0) + 1 })
  })
  return Array.from(counts.values()).sort((a, b) => b.count - a.count).slice(0, PALATE_NOTES).map(({ value }) => value)
}

const isNewToThem = ({ entry }: Cup) => entry.heard_of_roaster === false

const byRatingThenNew = (a: Cup, b: Cup) =>
  b.entry.rating - a.entry.rating || Number(isNewToThem(b)) - Number(isNewToThem(a))

const onePerRoaster = (cups: Cup[]) =>
  cups.filter((cup, i) => cups.findIndex(other => other.day.roasterName === cup.day.roasterName) === i)

const LIKED = 4
const SUGGESTIONS = 3

export const recapOf = (cups: Cup[]) => {
  const ranked = [...cups].sort(byRatingThenNew)
  return {
    top: ranked.filter(cup => cup.entry.rating === ranked[0].entry.rating),
    newRoasters: onePerRoaster(cups.filter(isNewToThem)).map(cup => cup.day.roasterName),
    palate: mostCommon(cups.flatMap(cup => cup.entry.tasted)),
    next: onePerRoaster(ranked.filter(cup => cup.entry.rating >= LIKED && cup.day.roasterSlug)).slice(0, SUGGESTIONS),
  }
}

export type RoasterWithShops = { company_id: string | null; shops: DbShop[] }

export const nextShop = ({ company_id, shops }: RoasterWithShops, visited: Set<string>): DbShop | undefined => {
  const isNew = (shop: DbShop) => !visited.has(shop.uuid)
  const own = shops.filter(shop => company_id && shop.company?.id === company_id)
  return own.find(isNew) ?? own[0] ?? shops.find(isNew)
}
