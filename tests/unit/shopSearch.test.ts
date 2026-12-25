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

  describe('hours, exclusions and choices', () => {
    const nights = (days: number[], closes_at: string) =>
      days.map(day_of_week => ({ day_of_week, opens_at: '10:00:00', closes_at, spans_midnight: true }))

    const town = [
      listing('Dawn', 'Shadyside', { amenities: ['free_wifi'], address: '12 N Highland Ave, Pittsburgh, PA 15206' }),
      listing('Dusk', 'Downtown', { address: '34 S Highland Ave, Pittsburgh, PA 15206', amenities: ['onsite_parking'] }),
      listing('Noon', 'Central Oakland', { address: '56 E Carson St, Pittsburgh, PA 15203', amenities: ['no_restroom'] }),
      listing('Mystery', 'Ross', { address: '715 East St, Pittsburgh, PA 15212' }),
      listing('802 Bean Company', 'Bloomfield', { address: '802 Liberty Ave, Pittsburgh, PA 15224', amenities: ['free_wifi', 'onsite_parking', 'dogs_inside'] }),
    ]
    const weekdaysOnly = everyDay('07:00:00', '15:00:00').slice(1, 6)
    const townHours = {
      Dawn: weekdaysOnly,
      Dusk: [...everyDay('10:00:00', '21:00:00').slice(0, 5), ...nights([5, 6], '02:00:00')],
      Noon: everyDay('08:00:00', '17:00:00').filter(({ day_of_week }) => day_of_week !== 1),
      '802 Bean Company': everyDay('08:00:00', '22:00:00').slice(0, 6),
    }
    const run = (query: string) => searchShops(town, query, townHours)
    const found = (query: string) => run(query).shops.map(({ properties }) => properties.name)

    test.each([
      ['not open on mondays oakland', ['Noon']],
      ['not open on mondays downtown', []],
      ['not open late downtown', []],
      ['closed mondays', ['Noon']],
      ['closed mon', ['Noon']],
      ['closed downtown on mondays', []],
      ['not closed on mondays', ['Dawn', 'Dusk', '802 Bean Company']],
      ['closed on weekends', ['Dawn']],
      ['open every day except monday', ['Noon']],
      ['not open on sundays', ['Dawn']],
      ['closes at 3pm', ['Dawn']],
      ['closes by 5', ['Dawn', 'Noon']],
      ['closed', []],
      ['closes early downtown', []],
    ])('"%s" is about being closed', (query, expected) => {
      expect(found(query)).toEqual(expected)
    })

    test.each([
      ['open 24 hours', []],
      ['open 24/7', []],
      ['open at 1am saturday', ['Dusk']],
      ['open at 12am friday', ['Dusk']],
      ['open at midnight', []],
      ['open mon-fri', ['Dawn', 'Dusk', '802 Bean Company']],
      ['open monday to friday', ['Dawn', 'Dusk', '802 Bean Company']],
      ['open sat and sun', ['Dusk', 'Noon']],
      ['open tues', ['Dawn', 'Dusk', 'Noon', '802 Bean Company']],
      ['open thurs past 9', ['802 Bean Company']],
      ['open saturday or sunday', ['Dusk', 'Noon', '802 Bean Company']],
      ['open late friday or saturday', ['Dusk', '802 Bean Company']],
      ['open tommorow', ['Dawn', 'Dusk', 'Noon', '802 Bean Company']],
    ])('"%s" reads days and times', (query, expected) => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-11-10T17:00:00Z'))
      expect(found(query)).toEqual(expected)
      vi.useRealTimers()
    })

    test('finds a shop that never closes', () => {
      const always = everyDay('00:00:00', '00:00:00').map(row => ({ ...row, spans_midnight: true }))
      const names = searchShops(town, 'open 24 hours', { ...townHours, Mystery: always }).shops.map(({ properties }) => properties.name)
      expect(names).toEqual(['Mystery'])
    })

    test('a time "tonight" is about today only', () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-11-13T17:00:00Z'))
      expect(found('open past 11 tonight')).toEqual(['Dusk'])
      expect(found('open at 9 tonight')).toEqual(['Dusk', '802 Bean Company'])
      vi.useRealTimers()
    })

    test.each([
      ['not downtown or oakland', ['Dawn', 'Mystery', '802 Bean Company']],
      ['wifi not downtown or shadyside', ['802 Bean Company']],
      ['open past 9 or parking', ['Dusk', '802 Bean Company']],
      ['parking or open past 9', ['Dusk', '802 Bean Company']],
      ['wifi or open past 9 shadyside', ['Dawn']],
      ['not noon', []],
      ['wifi not dawn', []],
      ['noon or wifi', ['Dawn', 'Noon', '802 Bean Company']],
      ['wifi or noon', ['Dawn', 'Noon', '802 Bean Company']],
    ])('"%s" keeps "not" and "or" with the right words', (query, expected) => {
      expect(found(query)).toEqual(expected)
    })

    test.each([
      ['on east carson', ['Noon']],
      ['north highland ave', ['Dawn']],
      ['s highland avenue', ['Dusk']],
      ['highland ave', ['Dawn', 'Dusk']],
      ['west liberty ave', []],
      ['east st', ['Mystery']],
      ['802 bean company liberty ave', ['802 Bean Company']],
      ['15203 carson street', ['Noon']],
      ['5 dog friendly cafes on liberty', ['802 Bean Company']],
      ['56 carson st', []],
    ])('"%s" finds the right end of the right street', (query, expected) => {
      expect(found(query)).toEqual(expected)
    })

    test.each([
      ['no restroom', ['Noon']],
      ['without a bathroom', ['Noon']],
      ["doesn't have a restroom", ['Noon']],
      ["don't have parking", []],
      ['wifi w/o parking', []],
      ["wifi that isn't in shadyside", ['802 Bean Company']],
    ])('"%s" is a request to go without', (query, expected) => {
      expect(found(query)).toEqual(expected)
    })

    test('describes exclusions and mixed choices', () => {
      expect(run('not downtown or oakland').note).toBe('Shops outside Downtown and Oakland')
      expect(run('parking or open past 9').note).toBe('Shops with parking or open past 9 PM most days')
      expect(run('closed mondays').note).toBe('Shops not open on Mondays')
      expect(run('closes at 3pm').note).toBe('Shops closing at 3 PM most days')
    })

    test('waits for hours whenever the search turns out to need them', () => {
      expect(searchShops(town, 'work spot hours', null).isWaitingForHours).toBe(true)
      expect(searchShops(town, 'open tommorow', null).isWaitingForHours).toBe(true)
    })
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

describe('telling a longer request from a place', () => {
  test.each([
    'open late', 'open tommorow', 'matcha', 'not downtown', 'shadyside or oakland', 'commonplace or afters', 'no parking', 'wifi on butler street',
  ])('"%s" is a request', query => {
    expect(searchShops(shops, query, {}).isNatural).toBe(true)
  })

  test('stays a request while its hours are loading', () => {
    expect(searchShops(shops, 'open late', null)).toMatchObject({ isWaitingForHours: true, isNatural: true })
  })

  test.each(['carnegie museum of art', '99 carson st', 'pitt', 'west liberty ave'])('"%s" could still be a place', query => {
    expect(searchShops(shops, query, {}).isNatural).toBe(false)
  })
})
