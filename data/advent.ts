import lineup from './advent.json'

// The advent calendar lineup: a Dynamic Coffee Roasters box, one Pittsburgh
// roaster's coffee per day, with the reading for each day hosted here.
//
// The lineup lives in advent.json. Only list coffee details a roaster has sent us;
// anything unconfirmed stays "To be announced". `roasterSlug` should match a row in the `roaster` table,
// or the day page drops its roaster section.
//
// Only `day`, `roasterName`, `coffee` and `notes` are required;
// everything else renders when present, so entries can be filled in over time.

export const ADVENT_DAYS = 25
export const ADVENT_YEAR = 2026

export interface AdventDay {
  day: number
  // Absent until the day's roaster is confirmed.
  roasterSlug?: string
  roasterName: string
  founded?: number
  agtron?: number
  coffee: string
  notes: string[]
  producer?: string
  origin?: string
  varietal?: string
  process?: string
  roast?: string
  blurb?: string
  // YouTube URL for the roaster's brew video. Empty until the video is recorded.
  videoURL?: string
}

export const ADVENT_LINEUP: AdventDay[] = lineup

const sortName = (name: string) => name.replace(/^The /, '')

export const ANNOUNCED_ROASTERS = Array.from(
  new Map(ADVENT_LINEUP.map(({ roasterName, roasterSlug }) => [roasterName, { name: roasterName, slug: roasterSlug }])).values(),
).sort((a, b) => sortName(a.name).localeCompare(sortName(b.name)))

export const findAdventDay = (day: number) => ADVENT_LINEUP.find(entry => entry.day === day)

export const adventCoffeeId = (day: number) => `advent-${ADVENT_YEAR}-${day}`

export const JOURNAL_LIMITS = { tasted: 20, note: 50, method: 100, body: 2000 }

export const findAdventDayByCoffeeId = (coffeeId: string) => ADVENT_LINEUP.find(entry => adventCoffeeId(entry.day) === coffeeId)
