import { describe, expect, test } from 'vitest'
import { searchShops } from '@/app/utils/shopSearch'
import { AMENITY_KEYS, amenityMap } from '@/lib/amenities'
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
  shop('Cafe Conmigo', 'Wexford'),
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
    ['north hills', ['Compass Point, Ross', 'Cafe Conmigo, Wexford']],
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

  test('"lots of outlets" leaves out shops with limited outlets', () => {
    const options = [shop('Plenty', 'Ross', ['outlets_abundant']), shop('Few', 'Ross', ['outlets_limited'])]
    expect(searchShops(options, 'lots of outlets').shops).toEqual([options[0]])
    expect(searchShops(options, 'outlets').shops).toEqual(options)
  })

  test.each(AMENITY_KEYS.map(key => [amenityMap[key].label, key]))('the site label "%s" finds only shops tagged %s', (label, key) => {
    const onePerAmenity = AMENITY_KEYS.map(amenity => shop('Zed', 'Ross', [amenity]))
    expect(searchShops(onePerAmenity, label).shops.map(({ properties }) => properties.amenities)).toEqual([[key]])
  })

  test('filler words after "no" do not turn it into a yes', () => {
    expect(found('no free wifi')).toEqual(['Spot of Coffee, Central Lawrenceville'])
    expect(found('no good pastries')).toEqual([])
    expect(found('shadyside without any pastries')).toEqual([])
  })

  test('an unfinished "no" does not hide results while typing', () => {
    expect(found('pastries no')).toEqual(found('pastries'))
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

  test.each([
    ['lville coffee', 'Lawrenceville Coffee', 'Upper Lawrenceville'],
    ['lebo coffee', 'Mt. Lebanon Coffee', 'Mt. Lebanon'],
    ['mount washington coffee', 'Mt. Washington Coffee', 'Mt. Washington'],
  ])('"%s" lists the whole neighborhood, not only namesakes', (query, namesake, neighborhood) => {
    const options = [shop(namesake, 'Shadyside'), shop('Zed', neighborhood), shop('Elsewhere', 'Shadyside')]
    expect(searchShops(options, query).shops).toEqual(options.slice(0, 2))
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

  test('explicit "or" matches either amenity, while "and" requires both', () => {
    const options = [
      shop('Wi-Fi only', 'Ross', ['free_wifi']),
      shop('Power only', 'Ross', ['outlets_limited']),
      shop('Both', 'Shadyside', ['free_wifi', 'outlets_limited']),
      shop('Neither', 'Ross'),
    ]
    expect(searchShops(options, 'wifi or outlets')).toMatchObject({
      shops: options.slice(0, 3),
      note: 'Shops with Wi-Fi or outlets',
    })
    expect(searchShops(options, 'wifi and outlets').shops).toEqual([options[2]])
    expect(searchShops(options, 'wifi or outlets in the north hills').shops).toEqual(options.slice(0, 2))
  })

  test('"or" still means either when filler words follow it', () => {
    expect(found('north hills or the south hills')).toEqual(found('north hills or south hills'))
    expect(found('drive thru or good pastries')).toEqual([
      'Big Dog Coffee, South Side Flats', 'Commonplace Coffee, Shadyside', 'Compass Point, Ross', 'Orbis Caffe, Mt. Lebanon',
    ])
  })

  test('explicit "or" matches either region', () => {
    expect(found('north hills or south hills')).toEqual([
      'Compass Point, Ross', 'Cafe Conmigo, Wexford', 'Orbis Caffe, Mt. Lebanon', 'Uptown Coffee, Mt. Lebanon',
    ])
  })

  test.each([
    ['pastries in shadyside or lebo', ['Commonplace Coffee, Shadyside', 'Orbis Caffe, Mt. Lebanon'], 'Shops with pastries in Shadyside or Mt. Lebanon'],
    ['lawrenceville or drive thru', ['Spot of Coffee, Central Lawrenceville', 'Afters Cafe, Upper Lawrenceville', 'Compass Point, Ross'], 'Shops (in Lawrenceville or with a drive-thru)'],
  ])('"%s" accepts either side when one is a neighborhood', (query, expected, note) => {
    expect(found(query)).toEqual(expected)
    expect(searchShops(shops, query).note).toBe(note)
  })

  test.each(['coffee shops in pittsburgh pa', 'coffee shops in Pittsburgh, PA'])('"%s" lists everything', query => {
    expect(found(query)).toHaveLength(shops.length)
  })

  test.each(['near me', 'coffee shops near me', 'coffee near me!'])('"%s" does not return the full catalog', query => {
    expect(found(query)).toEqual([])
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
  test.each(['wifi', 'pastries in the south hills', 'no wifi', 'no pastries', 'wifi strip district', 'pastreis'])(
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
