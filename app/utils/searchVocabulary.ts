import type { AmenityKey } from '@/lib/amenityKeys'
import type { TShop } from '@/types/shop-types'
import type { HoursRow } from '@/app/utils/hours'
import { areaForNeighborhood } from '@/app/utils/neighborhoodAreas'
import { cleanQuery, describesItselfAs, mentions } from '@/app/utils/searchText'
import { extractZipCode, placeNames } from '@/app/utils/utils'

export type ShopHours = Record<string, HoursRow[]>
export type TermKind = 'amenity' | 'mention' | 'roaster' | 'hours' | 'street' | 'place'

export type SearchTerm = {
  kind: TermKind
  label: string
  phrases: string[]
  matches: (shop: TShop, hours: ShopHours) => boolean
  rulesOut?: (shop: TShop, hours: ShopHours) => boolean
}

const amenity = (label: string, anyOf: AmenityKey[], phrases: string[], described: string[] = []): SearchTerm => ({
  kind: 'amenity',
  label,
  phrases,
  matches: shop =>
    anyOf.some(key => shop.properties.amenities?.includes(key)) ||
    described.some(phrase => describesItselfAs(shop, phrase)),
})

const place = (label: string, neighborhoods: string[], phrases: string[]): SearchTerm => ({
  kind: 'place',
  label,
  phrases,
  matches: shop => neighborhoods.includes(shop.properties.neighborhood),
})

const mention = (label: string, phrases: string[], evidence: string[] = phrases): SearchTerm => ({
  kind: 'mention',
  label,
  phrases,
  matches: shop => evidence.some(phrase => mentions(shop, phrase)),
})

const LAPTOP_PHRASES = [
  'laptop friendly', 'laptop', 'laptops', 'good for working', 'good for work', 'remote work', 'work remotely', 'work', 'working', 'workspace',
  'study', 'study spot', 'studying', 'coworking',
]

const SEARCH_TERMS: SearchTerm[] = [
  amenity('Wi-Fi', ['free_wifi'], ['wifi', 'wi fi', 'wify', 'internet', ...LAPTOP_PHRASES]),
  amenity('no Wi-Fi', ['no_wifi'], ['no wifi', 'no wi fi', 'no free wifi', 'without wifi']),
  amenity('outlets', ['outlets_abundant', 'outlets_limited'], [
    'outlets', 'outlet', 'power outlets', 'plugs', 'plug', 'charging', ...LAPTOP_PHRASES,
  ]),
  amenity('lots of outlets', ['outlets_abundant'], ['lots of outlets', 'plenty of outlets', 'abundant outlets']),
  amenity('limited outlets', ['outlets_limited'], ['limited outlets', 'few outlets']),
  amenity('pastries', ['pastries'], ['pastries', 'pastry', 'pastrys', 'baked goods']),
  amenity('a full food menu', ['full_food_menu'], ['full food menu', 'full menu', 'food menu']),
  amenity('food', ['full_food_menu'], ['food', 'eat', 'meal'], [
    'breakfast', 'lunch', 'brunch', 'sandwich', 'panini', 'full menu', 'all day menu',
  ]),
  amenity('breakfast or a full menu', ['full_food_menu'], ['breakfast'], ['breakfast', 'brunch']),
  amenity('brunch or a full menu', ['full_food_menu'], ['brunch'], ['brunch', 'breakfast']),
  amenity('lunch or a full menu', ['full_food_menu'], ['lunch'], ['lunch', 'sandwich', 'panini', 'salad', 'soup']),
  amenity('snacks', ['snacks'], ['snacks', 'snack']),
  amenity('dogs allowed', ['dogs_inside', 'dogs_patio'], [
    'dog friendly', 'dogs allowed', 'dogs', 'dog', 'pet friendly', 'pets',
  ]),
  amenity('dogs allowed inside', ['dogs_inside'], ['dogs inside', 'dogs allowed inside', 'dogs indoors']),
  amenity('dogs on the patio', ['dogs_patio'], ['dog friendly patio', 'dogs on patio', 'dog patio']),
  amenity('outdoor seating', ['patio_seating', 'sidewalk_seating'], [
    'outdoor seating', 'outside seating', 'outdoor', 'outdoors', 'outside', 'sit outside',
  ]),
  amenity('a patio', ['patio_seating'], ['patio seating', 'patio'], ['patio']),
  amenity('sidewalk seating', ['sidewalk_seating'], ['sidewalk seating', 'sidewalk']),
  amenity('spacious seating', ['seating_spacious'], [
    'spacious seating', 'spacious', 'lots of seating', 'lots of seats', 'big seating', 'big space', 'roomy',
  ]),
  amenity('moderate seating', ['seating_moderate'], ['moderate seating']),
  amenity('tight seating', ['seating_tight'], ['tight seating', 'limited seating']),
  amenity('parking', ['onsite_parking', 'street_parking', 'garage_nearby'], ['parking', 'car park']),
  amenity('onsite parking', ['onsite_parking'], ['onsite parking', 'on site parking', 'parking lot']),
  amenity('street parking', ['street_parking'], ['street parking']),
  amenity('a garage nearby', ['garage_nearby'], ['parking garage', 'garage parking', 'nearby garage', 'garage nearby', 'garage']),
  amenity('a restroom', ['restroom'], ['restroom', 'restrooms', 'bathroom', 'bathrooms', 'toilet', 'toilets']),
  amenity('no restroom', ['no_restroom'], ['no', 'without'].flatMap(word =>
    ['restroom', 'restrooms', 'bathroom', 'bathrooms', 'toilet', 'toilets', 'public restroom'].map(room => `${word} ${room}`),
  )),
  amenity('a drive-thru', ['drive_thru'], ['drive thru', 'drive through', 'drivethru', 'drive up']),
  amenity('cash only', ['cash_only'], ['cash only']),
  amenity('card only', ['card_only'], ['card only', 'cards only', 'cashless']),

  mention('matcha', ['matcha']),
  mention('chai', ['chai']),
  mention('tea', ['tea', 'teas', 'loose leaf', 'loose leaf tea', 'tea house']),
  mention('bubble tea', ['bubble tea', 'boba']),
  mention('cold brew', ['cold brew', 'nitro', 'nitro cold brew']),
  mention('pour-over', ['pour over', 'pour overs', 'pourover', 'pourovers', 'chemex', 'v60']),
  mention('single origin coffee', ['single origin', 'single origins']),
  mention('smoothies', ['smoothie', 'smoothies']),
  mention('juice', ['juice', 'juices']),
  mention('alt milks', ['alt milk', 'alt milks', 'oat milk', 'almond milk', 'non dairy', 'dairy free']),
  mention('ice cream', ['ice cream', 'gelato', 'soft serve', 'affogato']),
  mention('bagels', ['bagel', 'bagels']),
  mention('donuts', ['donut', 'donuts', 'doughnut', 'doughnuts']),
  mention('croissants', ['croissant', 'croissants']),
  mention('cookies', ['cookie', 'cookies']),
  mention('cake', ['cake', 'cakes', 'cupcake', 'cupcakes']),
  mention('dessert', ['dessert', 'desserts', 'sweets'], ['dessert', 'sweets', 'cake', 'pie', 'tiramisu', 'cookie', 'ice cream']),
  mention('waffles', ['waffle', 'waffles']),
  mention('crepes', ['crepe', 'crepes']),
  mention('toast', ['toast']),
  mention('French toast', ['french toast']),
  mention('hot dogs', ['hot dog', 'hot dogs']),
  mention('sandwiches', ['sandwich', 'sandwiches', 'panini', 'paninis']),
  mention('salads', ['salad', 'salads']),
  mention('soup', ['soup', 'soups']),
  mention('pizza', ['pizza']),
  mention('empanadas', ['empanada', 'empanadas']),
  mention('arepas', ['arepa', 'arepas']),
  mention('vegan options', ['vegan', 'vegan food', 'vegan options'], ['vegan']),
  mention('gluten-free options', ['gluten free', 'celiac']),
  mention('a bakery', ['bakery', 'bakeries', 'bakehouse', 'bake shop', 'fresh bread']),
  mention('beer', ['beer', 'beers', 'brewery', 'taproom']),
  mention('wine', ['wine', 'wine bar']),
  mention('cocktails', ['cocktail', 'cocktails', 'espresso martini']),
  mention('alcohol', ['alcohol', 'boozy', 'booze'], ['alcohol', 'cocktail', 'beer', 'wine']),
  mention('books', ['book', 'books', 'bookstore', 'bookshop', 'book store']),
  mention('vinyl records', ['vinyl', 'records', 'record store', 'record shop']),
  mention('live music', ['live music', 'open mic', 'concerts']),
  mention('games', ['games', 'board games', 'arcade', 'bowling']),
  mention('art', ['art', 'gallery', 'art gallery', 'local art']),
  mention('a kids’ play space', ['kids', 'kid friendly', 'children', 'play area', 'toddler', 'toddlers', 'family friendly'], [
    'play space', 'play area', 'play cafe', 'indoor play', 'playroom', 'kid friendly',
  ]),
  mention('events', ['events', 'event space', 'classes', 'workshops']),
  mention('plants', ['plants', 'plant shop']),
  mention('clothing', ['clothing', 'clothes', 'boutique']),
  mention('a rooftop', ['rooftop', 'roof deck']),
  mention('Vietnamese', ['vietnamese']),
  mention('Turkish', ['turkish']),
  mention('Italian', ['italian']),
  mention('Greek', ['greek']),
  mention('French', ['french']),
  mention('Yemeni', ['yemeni', 'yemen']),
  mention('Mexican', ['mexican']),
  mention('Colombian', ['colombian', 'colombia']),

  {
    kind: 'amenity',
    label: 'a house roast',
    phrases: [
      'in house roaster', 'house roaster', 'roasts in house', 'roasted in house', 'roasts their own', 'roast their own',
      'roastery', 'roasteries', 'own beans', 'local roaster', 'local roasters', 'small batch roaster',
    ],
    matches: shop => Boolean(shop.properties.roaster?.inHouse),
  },

  place('the North Hills', [
    'Bellevue', 'Ben Avon', 'Bradford Woods', 'McCandless', 'Ross', 'Shaler', 'Treesdale', 'Warrendale', 'West View', 'Wexford',
  ], ['north hills', 'northhills']),
  place('the South Hills', [
    'Bethel Park', 'Brentwood', 'Bridgeville', 'Brookline', 'Castle Shannon', 'Dormont', 'Mt. Lebanon', 'Pleasant Hills',
  ], ['south hills', 'southhills']),
  place('the East End', [
    'Bloomfield', 'Central Lawrenceville', 'Central Oakland', 'East Liberty', 'Friendship', 'Garfield', 'Highland Park',
    'Homewood South', 'Larimer', 'Lower Lawrenceville', 'Morningside', 'North Oakland', 'North Point Breeze',
    'Regent Square', 'Shadyside', 'South Oakland', 'South Point Breeze', 'Squirrel Hill North', 'Squirrel Hill South',
    'Upper Lawrenceville', 'West Oakland',
  ], ['east end']),
  place('the North Side', [
    'Allegheny West', 'Brighton Heights', 'Central Northside', 'East Allegheny', 'Mexican War Streets', 'North Shore',
    'Troy Hill',
  ], ['north side', 'northside']),
  place('the Fox Chapel area', ['Aspinwall', 'Blawnox', 'Indiana Township', "O'Hara", 'Sharpsburg'], ['fox chapel']),
  place('the McKnight Road area', ['McCandless', 'Ross'], ['mcknight', 'mcknight road', 'mcknight rd']),
  place('Oakland', ['Central Oakland', 'North Oakland', 'South Oakland', 'West Oakland'], [
    'pitt', 'cmu', 'university of pittsburgh', 'carnegie mellon', 'upmc presbyterian', 'schenley',
  ]),
  place('the Strip District', ['Strip District'], ['strip district', 'the strip', 'strip']),
  place('Uptown', ['Bluff'], ['uptown', 'duquesne university', 'ppg paints arena']),
  place('the North Shore', ['North Shore'], [
    'pnc park', 'acrisure stadium', 'acrisure', 'heinz field', 'the stadium', 'stadium', 'stadiums', 'science center',
  ]),
  place('Downtown', ['Downtown', 'Central Business District'], [
    'market square', 'cultural district', 'convention center', 'golden triangle',
  ]),
  place('the Waterfront area', ['Homestead', 'Munhall', 'West Homestead'], ['the waterfront', 'waterfront']),
  place('Lawrenceville near Children’s Hospital', ['Central Lawrenceville'], [
    "children's hospital", 'childrens hospital',
  ]),
  place('the airport area', ['Coraopolis', 'Moon'], ['airport', 'the airport']),
  place('Bakery Square', ['Larimer'], ['bakery square']),
  place('the Hill District', ['Crawford-Roberts'], ['hill district', 'the hill']),
  place('Deutschtown', ['East Allegheny'], ['deutschtown']),
  place('Station Square', ['South Shore'], ['station square']),
]

const unique = <T>(items: T[]) => Array.from(new Set(items))

const placePhrases = (name: string) => {
  const phrase = cleanQuery(name)
  return unique([...placeNames(phrase), phrase.replace(/^mt\. /, 'mt '), phrase.replace(/'/g, '')])
}

const neighborhoodTerms = (shops: TShop[]) => {
  const neighborhoods = unique(shops.map(shop => shop.properties.neighborhood).filter(Boolean))
  const names = unique([...neighborhoods, ...neighborhoods.map(areaForNeighborhood)])
  return names.map(name =>
    place(
      name,
      neighborhoods.filter(neighborhood => neighborhood === name || areaForNeighborhood(neighborhood) === name),
      placePhrases(name),
    ),
  )
}

const STREET_SUFFIXES: Record<string, string[]> = {
  St: ['st', 'street'],
  Ave: ['ave', 'avenue', 'av'],
  Blvd: ['blvd', 'boulevard'],
  Rd: ['rd', 'road'],
  Hwy: ['hwy', 'highway'],
  Dr: ['dr', 'drive'],
  Way: ['way'],
  Pl: ['pl', 'place'],
}

const ORDINAL_WORDS: Record<string, string> = { '4th': 'fourth', '5th': 'fifth', '6th': 'sixth', '8th': 'eighth', '10th': 'tenth' }

const STREET_PATTERN = /^\d\S*\s+(?:1\/2\s+)?(?:([NSEW]|North|South|East|West)\.?\s+)?(.+?)\s+(St|Ave|Blvd|Rd|Hwy|Dr|Way|Pl|Street|Avenue|Boulevard|Road|Highway|Drive|Place)\b/

const streetOf = (shop: TShop) => {
  const [, facing, written, ending] = shop.properties.address?.match(STREET_PATTERN) ?? []
  if (!written) return null
  const [numbered] = Object.entries(ORDINAL_WORDS).find(([, word]) => word === written.toLowerCase()) ?? []
  const suffix = Object.keys(STREET_SUFFIXES).find(short => STREET_SUFFIXES[short].includes(ending.toLowerCase())) ?? ending
  return { direction: facing?.[0] ?? '', name: numbered ?? written, suffix }
}

const DIRECTIONS: Record<string, string> = { N: 'north', S: 'south', E: 'east', W: 'west' }

const streetPhrases = (direction: string, name: string, suffix: string) => {
  const names = [cleanQuery(name), ORDINAL_WORDS[name]].filter(Boolean)
  const facings = direction ? [`${direction.toLowerCase()} `, `${DIRECTIONS[direction]} `] : ['']
  return facings.flatMap(facing => names.flatMap(street => [
    ...(Object.values(DIRECTIONS).includes(`${facing}${street}`) ? [] : [`on ${facing}${street}`]),
    ...STREET_SUFFIXES[suffix].map(ending => `${facing}${street} ${ending}`),
  ]))
}

const streetTerm = (direction: string, name: string, suffix: string): SearchTerm => ({
  kind: 'street',
  label: [direction, name, suffix].filter(Boolean).join(' '),
  phrases: streetPhrases(direction, name, suffix),
  matches: shop => {
    const street = streetOf(shop)
    return street?.name === name && street.suffix === suffix && (!direction || street.direction === direction)
  },
})

const streetTerms = (shops: TShop[]): SearchTerm[] => {
  const keys = shops.flatMap(shop => {
    const street = streetOf(shop)
    return street ? ['', street.direction].map(direction => `${direction}|${street.name}|${street.suffix}`) : []
  })
  return unique(keys).map(key => {
    const [direction, name, suffix] = key.split('|')
    return streetTerm(direction, name, suffix)
  })
}

const zipTerms = (shops: TShop[]): SearchTerm[] =>
  unique(shops.map(shop => extractZipCode(shop.properties.address)).filter(Boolean)).map(zip => ({
    kind: 'place',
    label: zip,
    phrases: [zip],
    matches: shop => extractZipCode(shop.properties.address) === zip,
  }))

const SERVING_WORDS = ['serve', 'serves', 'serving', 'pour', 'pours', 'pouring', 'brew', 'brews', 'use', 'uses', 'using', 'with', 'has', 'sell', 'sells', 'carry', 'carries']
const GENERIC_BUSINESS_WORDS = /\s+(?:coffee|roasters?|espresso|collab|company|co\.?|tea|exchange|&)$/

const shortBusinessName = (name: string): string => {
  const shorter = name.replace(GENERIC_BUSINESS_WORDS, '')
  return shorter === name ? name : shortBusinessName(shorter)
}

const roasterPhrases = (roaster: string) => {
  const short = shortBusinessName(cleanQuery(roaster))
  const verbs = SERVING_WORDS.flatMap(verb => [`${verb} ${short}`, `${verb} ${short} coffee`, `${verb} ${short} beans`])
  return [...verbs, `${short} beans`, `${short} coffee beans`]
}

const roasterTerms = (shops: TShop[]): SearchTerm[] =>
  unique(shops.flatMap(shop => shop.properties.roaster?.name ?? [])).map(roaster => ({
    kind: 'roaster',
    label: roaster,
    phrases: roasterPhrases(roaster),
    matches: shop => shop.properties.roaster?.name === roaster,
  }))

export const termsFor = (shops: TShop[]): SearchTerm[] => [
  ...SEARCH_TERMS,
  ...neighborhoodTerms(shops),
  ...streetTerms(shops),
  ...zipTerms(shops),
  ...roasterTerms(shops),
]
