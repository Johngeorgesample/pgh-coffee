import { describe, expect, test } from 'vitest'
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

  test.each(['wifi & outlets', 'wifi + outlets', 'wifi or outlets', 'wifi/outlets', 'wifi, outlets?'])('"%s" reads like "wifi and outlets"', query => {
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

  test.each(['commonplace', 'big dog', 'big dog south side', 'uptown mt lebanon', 'no pastries'])('stays quiet for "%s"', query => {
    expect(note(query)).toBeNull()
  })
})

describe('telling a request from a place', () => {
  test.each(['wifi', 'pastries in the south hills', 'no wifi', 'no pastries', 'coffee near me', 'wifi strip district', 'pastreis'])(
    '"%s" is a request',
    query => {
      expect(searchShops(shops, query).isNatural).toBe(true)
    },
  )

  test.each([
    'heinz hall', 'shadyside', 'north hills', 'big dog', 'commonplace', '5230 centre ave', '15222', 'smithfield parking garage', '',
  ])('"%s" could still be a place or a shop', query => {
    expect(searchShops(shops, query).isNatural).toBe(false)
  })
})
