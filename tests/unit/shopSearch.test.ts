import { describe, expect, test, vi } from 'vitest'
import { searchShops } from '@/app/utils/shopSearch'
import { TShop } from '@/types/shop-types'

const shop = (name: string, neighborhood: string, amenities: string[] = []) =>
  ({ type: 'Feature', geometry: { type: 'Point', coordinates: [-80, 40.4] }, properties: { name, neighborhood, amenities } }) as unknown as TShop

const shops = [
  shop('Big Dog Coffee', 'South Side Flats', ['free_wifi', 'pastries']),
  shop('Commonplace Coffee', 'Squirrel Hill South', ['free_wifi', 'outlets_limited', 'dogs_patio']),
  shop('Commonplace Coffee', 'Shadyside', ['pastries']),
  shop('Spot of Coffee', 'Central Lawrenceville', ['no_wifi']),
  shop('Afters Cafe', 'Upper Lawrenceville', ['free_wifi']),
  shop('Compass Point', 'Ross', ['free_wifi', 'drive_thru']),
  shop('Orbis Caffe', 'Mt. Lebanon', ['pastries']),
  shop('Uptown Coffee', 'Mt. Lebanon'),
  shop('Fig Tree', 'Bluff'),
  shop('The Coffee Tree Roasters', 'Shadyside'),
  shop('La Prima', 'Strip District'),
]

const found = (query: string) =>
  searchShops(shops, query).shops.map(({ properties }) => `${properties.name}, ${properties.neighborhood}`)

describe('searchShops', () => {
  test.each([
    ['pastries', ['Big Dog Coffee, South Side Flats', 'Commonplace Coffee, Shadyside', 'Orbis Caffe, Mt. Lebanon']],
    ['drive-through', ['Compass Point, Ross']],
    ['the strip', ['La Prima, Strip District']],
    ['north hills', ['Compass Point, Ross']],
    ['wifi lawrenceville', ['Afters Cafe, Upper Lawrenceville']],
    ['pastries in the south hills', ['Orbis Caffe, Mt. Lebanon']],
    ['commonplace pastries', ['Commonplace Coffee, Shadyside']],
    ['somewhere to work squirrel hill', ['Commonplace Coffee, Squirrel Hill South']],
    ['laptop friendly', ['Commonplace Coffee, Squirrel Hill South']],
  ])('"%s" is understood as amenities and places', (query, expected) => {
    expect(found(query)).toEqual(expected)
  })

  test('"no wifi" does not return shops with wifi', () => {
    expect(found('no wifi')).toEqual(['Spot of Coffee, Central Lawrenceville'])
  })

  test('a "no" search never returns the opposite', () => {
    expect(found('no pastries')).toEqual([])
    expect(found('shadyside no pastries')).toEqual([])
    expect(found('commonplace without wifi')).toEqual([])
  })

  test('a shop name that contains an amenity word finds only that shop', () => {
    expect(found('big dog')).toEqual(['Big Dog Coffee, South Side Flats'])
  })

  test('a word that is both a shop name and a place finds both', () => {
    expect(found('uptown')).toEqual(['Uptown Coffee, Mt. Lebanon', 'Fig Tree, Bluff'])
  })

  test('a place word in a shop name does not hide that shop', () => {
    expect(found('uptown coffee mt. lebanon')).toEqual(['Uptown Coffee, Mt. Lebanon'])
    expect(found('uptown mt lebanon')).toEqual(['Uptown Coffee, Mt. Lebanon'])
  })

  test('filler words in a shop name still count', () => {
    expect(found('the coffee tree')).toEqual(['The Coffee Tree Roasters, Shadyside'])
  })

  test('a neighborhood plus "coffee" lists the whole neighborhood', () => {
    expect(found('lawrenceville coffee')).toEqual(['Spot of Coffee, Central Lawrenceville', 'Afters Cafe, Upper Lawrenceville'])
  })

  test('a shop and place search does not widen to the whole neighborhood', () => {
    expect(found('spot of coffee lawrenceville')).toEqual(['Spot of Coffee, Central Lawrenceville'])
  })

  test.each(['comonplace', 'commonplcae', 'squirel hil commonplace'])('typo "%s" still finds the shop', query => {
    expect(found(query)).toContain('Commonplace Coffee, Squirrel Hill South')
  })

  test.each(['wifi & outlets', 'wifi + outlets', 'wifi/outlets', 'wifi, outlets?'])('"%s" reads like "wifi and outlets"', query => {
    expect(found(query)).toEqual(found('wifi and outlets'))
  })

  test.each(['coffee shops near me', 'coffee shops in pittsburgh pa', 'coffee shops in Pittsburgh, PA', 'coffee near me!'])('"%s" lists everything', query => {
    expect(found(query)).toHaveLength(shops.length)
  })

  test.each(['ice cream', 'cranberry', 'starbucks', 'cake', 'toast', 'room', 'plum', 'bike'])('"%s" finds nothing instead of guessing', query => {
    expect(found(query)).toEqual([])
  })
})

describe('search speed', () => {
  test.each(['lebo', 'mt lebo', 'mt lebanon'])('"%s" does not stall the page', query => {
    const manyShops = Array.from({ length: 200 }, (_, i) => shop(`Shop ${i}`, i % 20 ? 'Shadyside' : 'Mt. Lebanon'))
    const start = performance.now()
    expect(searchShops(manyShops, query).shops).toHaveLength(10)
    expect(performance.now() - start).toBeLessThan(500)
  })
})

describe('search note', () => {
  const note = (query: string) => searchShops(shops, query).note

  test('says how a search was understood', () => {
    expect(note('dog friendly north hills')).toBe('Shops with dogs allowed in the North Hills')
    expect(note('commonplace wifi')).toBe('“commonplace” shops with Wi-Fi')
  })

  test('admits when some shops only match by name', () => {
    expect(note('uptown')).toBe('Shops in Uptown, or with “uptown” in the name')
  })

  test('says when a typo was corrected', () => {
    expect(note('comonplace')).toBe('Showing results for “commonplace”')
  })

  test.each(['commonplace', 'big dog', 'big dog south side', 'uptown mt lebanon'])('stays quiet for "%s"', query => {
    expect(note(query)).toBeNull()
  })
})

describe('natural language', () => {
  const everyDay = (opens_at: string, closes_at: string) =>
    [0, 1, 2, 3, 4, 5, 6].map(day_of_week => ({ day_of_week, opens_at, closes_at, spans_midnight: false }))

  const listing = (name: string, neighborhood: string, details: Record<string, unknown> = {}) => {
    const plain = shop(name, neighborhood)
    return { ...plain, properties: { ...plain.properties, uuid: name, address: '1 Main St, Pittsburgh, PA 15201', ...details } } as TShop
  }

  const listings = [
    listing('Owl', 'Downtown', { description: 'Pours matcha and bagels late into the night.', amenities: ['free_wifi'] }),
    listing('Lark', 'Shadyside', { description: 'A former bank with a fireplace.', amenities: ['outlets_abundant'] }),
    listing('Wren', 'Central Oakland', { address: '12 E Carson St, Pittsburgh, PA 15203', amenities: ['free_wifi'] }),
    listing('Finch', 'Bloomfield', { address: '9 Fifth Avenue, Pittsburgh, PA 15201', roaster: { name: 'La Prima Espresso', slug: 'la-prima', inHouse: false } }),
    listing('The Soft Spot', 'Bloomfield', { description: 'Hot dogs and espresso.' }),
  ]

  const hours = {
    Owl: everyDay('09:00:00', '23:00:00'),
    Lark: everyDay('06:00:00', '15:00:00'),
    Wren: everyDay('08:00:00', '18:00:00').slice(1),
    Finch: [...everyDay('08:00:00', '16:00:00').slice(0, 5), { day_of_week: 5, opens_at: '08:00:00', closes_at: '01:00:00', spans_midnight: true }],
  }

  const names = (query: string) => searchShops(listings, query, hours).shops.map(({ properties }) => properties.name)

  test.each([
    ['where can i get matcha', ['Owl']],
    ['bagel', ['Owl']],
    ['fireplace', ['Lark']],
    ['hot dog', ['The Soft Spot']],
    ['who serves la prima', ['Finch']],
    ['east carson street', ['Wren']],
    ['5th ave', ['Finch']],
    ['wifi 15203', ['Wren']],
    ['coffee near pitt', ['Wren']],
  ])('"%s" searches descriptions, roasters, streets and landmarks', (query, expected) => {
    expect(names(query)).toEqual(expected)
  })

  test.each([
    ['open late', ['Owl']],
    ['open until 11pm', ['Owl']],
    ['open early', ['Lark']],
    ['open by 6', ['Lark']],
    ['open at 7am', ['Lark']],
    ['open past 9 on friday', ['Owl', 'Finch']],
    ['open past midnight on friday', ['Finch']],
    ['open sundays', ['Owl', 'Lark', 'Finch']],
    ['wifi open sunday', ['Owl']],
  ])('"%s" searches opening hours', (query, expected) => {
    expect(names(query)).toEqual(expected)
  })

  test.each([
    ['wifi or outlets', ['Owl', 'Lark', 'Wren']],
    ['shadyside or oakland', ['Lark', 'Wren']],
    ['shadyside and oakland', ['Lark', 'Wren']],
    ['wifi not downtown', ['Wren']],
    ['wifi outside of downtown', ['Wren']],
    ['lark or finch', ['Lark', 'Finch']],
  ])('"%s" combines and excludes', (query, expected) => {
    expect(names(query)).toEqual(expected)
  })

  test('"recommend a spot" is not a search for The Soft Spot', () => {
    expect(names('recommend a spot with matcha')).toEqual(['Owl'])
  })

  test('a street address is left for the address search', () => {
    expect(names('99 carson st')).toEqual([])
  })

  test('says which words it could not use', () => {
    const { shops: found, note } = searchShops(listings, 'romantic wifi downtown', hours)
    expect(found.map(({ properties }) => properties.name)).toEqual(['Owl'])
    expect(note).toBe('Shops with Wi-Fi in Downtown, ignoring “romantic”')
  })

  test('explains that a missing amenity is not recorded', () => {
    expect(searchShops(listings, 'no parking', hours)).toMatchObject({
      shops: [],
      note: 'Listings don’t say when a shop has no parking',
    })
  })

  test('waits for hours instead of reporting that nothing is open', () => {
    expect(searchShops(listings, 'open late', null)).toMatchObject({ shops: [], isWaitingForHours: true })
    expect(searchShops(listings, 'matcha', null).isWaitingForHours).toBe(false)
  })

  test('"open now" follows the clock in Pittsburgh', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-11T02:00:00Z'))
    expect(names('open now')).toEqual(['Owl'])
    vi.setSystemTime(new Date('2026-11-11T12:00:00Z'))
    expect(names('open now')).toEqual(['Lark'])
    vi.useRealTimers()
  })
})
