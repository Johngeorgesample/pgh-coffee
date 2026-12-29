import type { AmenityKey } from '@/lib/amenityKeys'

export type SearchTerm = { label: string; phrases: string[] } & (
  | { kind: 'place'; neighborhoods: string[] }
  | { kind: 'amenity'; anyOf: AmenityKey[] }
)

const amenity = (label: string, anyOf: AmenityKey[], phrases: string[]): SearchTerm => ({
  kind: 'amenity',
  label,
  anyOf,
  phrases,
})

const place = (label: string, neighborhoods: string[], phrases: string[]): SearchTerm => ({
  kind: 'place',
  label,
  neighborhoods,
  phrases,
})

const LAPTOP_PHRASES = [
  'laptop friendly', 'laptop', 'laptops', 'good for working', 'good for work', 'remote work', 'work remotely', 'work', 'working', 'workspace',
  'study', 'study spot', 'studying', 'coworking',
]

export const SEARCH_TERMS: SearchTerm[] = [
  amenity('Wi-Fi', ['free_wifi'], ['wifi', 'wi fi', 'wify', 'internet', ...LAPTOP_PHRASES]),
  amenity('no Wi-Fi', ['no_wifi'], ['no wifi', 'no wi fi', 'no free wifi', 'without wifi']),
  amenity('outlets', ['outlets_abundant', 'outlets_limited'], [
    'outlets', 'outlet', 'power outlets', 'plugs', 'plug', 'charging', ...LAPTOP_PHRASES,
  ]),
  amenity('lots of outlets', ['outlets_abundant'], ['lots of outlets', 'plenty of outlets', 'abundant outlets']),
  amenity('limited outlets', ['outlets_limited'], ['limited outlets', 'few outlets']),
  amenity('pastries', ['pastries'], ['pastries', 'pastry', 'baked goods', 'croissant', 'croissants']),
  amenity('a full food menu', ['full_food_menu'], [
    'full food menu', 'full menu', 'food menu', 'food', 'lunch', 'breakfast', 'brunch', 'sandwich', 'sandwiches',
  ]),
  amenity('snacks', ['snacks'], ['snacks', 'snack']),
  amenity('dogs allowed', ['dogs_inside', 'dogs_patio'], [
    'dog friendly', 'dogs allowed', 'dogs', 'dog', 'pet friendly', 'pets',
  ]),
  amenity('dogs allowed inside', ['dogs_inside'], ['dogs inside', 'dogs allowed inside', 'dogs indoors']),
  amenity('dogs on the patio', ['dogs_patio'], ['dog friendly patio', 'dogs on patio', 'dog patio']),
  amenity('outdoor seating', ['patio_seating', 'sidewalk_seating'], [
    'outdoor seating', 'outside seating', 'outdoor', 'outdoors', 'outside', 'sit outside',
  ]),
  amenity('a patio', ['patio_seating'], ['patio seating', 'patio']),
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
  amenity('no restroom', ['no_restroom'], [
    'no restroom', 'no restrooms', 'no bathroom', 'no bathrooms', 'without restroom', 'without a restroom',
  ]),
  amenity('a drive-thru', ['drive_thru'], ['drive thru', 'drive through', 'drivethru', 'drive up']),
  amenity('cash only', ['cash_only'], ['cash only']),
  amenity('card only', ['card_only'], ['card only', 'cards only', 'cashless']),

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
  place('Oakland', ['Central Oakland', 'North Oakland', 'South Oakland', 'West Oakland'], ['pitt', 'cmu']),
  place('the Strip District', ['Strip District'], ['strip district', 'the strip', 'strip']),
  place('Uptown', ['Bluff'], ['uptown']),
  place('the Hill District', ['Crawford-Roberts'], ['hill district', 'the hill']),
  place('Deutschtown', ['East Allegheny'], ['deutschtown']),
  place('Station Square', ['South Shore'], ['station square']),
]
