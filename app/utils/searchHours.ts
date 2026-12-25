import { formatTime, isOpenNow, pittsburghNow, toMinutes, type HoursRow } from '@/app/utils/hours'

type TimeRule = { kind: 'until' | 'past' | 'by' | 'at'; minutes: number }
type HoursQuery = { days: number[]; dayLabel: string; rule: TimeRule | null; isNow: boolean }
export type HoursMatch = { phrases: string[]; label: string; matches: (rows: HoursRow[]) => boolean }

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MOST_DAYS = 4
const NOON = 12 * 60
const MIDNIGHT = 24 * 60

const TIME = String.raw`(?:(\d{1,2})(?::(\d\d))?\s*([ap])?\.?(?:m\b\.?)?|(midnight|noon))(?![a-z0-9])`
const timePattern = (words: string) =>
  new RegExp(String.raw`(?<![a-z0-9])(?:(?:is |are |stays? |thats )*open(?:s|ed)? )?(?:${words}) ${TIME}`)

const RULE_PATTERNS: [TimeRule['kind'], RegExp][] = [
  ['until', timePattern('until|till|til|to')],
  ['past', timePattern('past|after|later than')],
  ['by', timePattern('by|before|earlier than')],
  ['at', timePattern('at|around')],
  ['at', new RegExp(String.raw`(?<![a-z0-9])open ${TIME}`)],
  ['at', /(?<![a-z0-9])(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\b\.?/],
]

const defaultsToMorning = (kind: TimeRule['kind'], hour: number) => kind === 'by' || (kind === 'at' && hour >= 5 && hour <= 11)

const clockMinutes = (kind: TimeRule['kind'], [, hour, minute, meridiem, word]: RegExpMatchArray) => {
  if (word) return word === 'noon' ? NOON : MIDNIGHT
  const twelveHour = Number(hour) % 12
  const isMorning = meridiem ? meridiem === 'a' : defaultsToMorning(kind, Number(hour))
  const minutes = (isMorning ? twelveHour : twelveHour + 12) * 60 + Number(minute ?? 0)
  return kind !== 'by' && kind !== 'at' && minutes < 5 * 60 ? minutes + MIDNIGHT : minutes
}

const NAMED_RULES: [RegExp, TimeRule][] = [
  [/(?<![a-z0-9])(?:(?:stays? )?open )?(?:late at night|late night|later|late)(?![a-z0-9])/, { kind: 'past', minutes: 20 * 60 }],
  [/(?<![a-z0-9])(?:(?:stays? )?open )?(?:in the |at |after )?(?:evenings?|night|nights|work hours|dinner)(?![a-z0-9])/, { kind: 'past', minutes: 18 * 60 }],
  [/(?<![a-z0-9])(?:open )?after work(?![a-z0-9])/, { kind: 'past', minutes: 18 * 60 }],
  [/(?<![a-z0-9])(?:opens? )?(?:before work|early morning|early)(?![a-z0-9])/, { kind: 'by', minutes: 6 * 60 + 30 }],
]

const DAY_PATTERNS: [RegExp, number[], string][] = [
  [/(?<![a-z0-9])(?:open )?(?:on )?(?:the )?weekends?(?![a-z0-9])/, [6, 0], 'on weekends'],
  [/(?<![a-z0-9])(?:open )?(?:on )?weekdays?(?![a-z0-9])/, [1, 2, 3, 4, 5], 'on weekdays'],
  ...DAY_NAMES.map((name, day): [RegExp, number[], string] => {
    const long = name.toLowerCase()
    const short = long.slice(0, 3)
    return [
      new RegExp(`(?<![a-z0-9])(?:(?:open )?(?:on )?${long}s?|(?:open |on )${short})(?![a-z0-9])`),
      [day],
      `on ${name}s`,
    ]
  }),
]

const EVERY_DAY_PATTERN = /(?<![a-z0-9])(?:open )?(?:every day|(?:7|seven) days(?: a week)?)(?![a-z0-9])/

const NOW_PATTERN = /(?<![a-z0-9])(?:(?:currently |thats |is )?open (?:right now|now|currently)|currently open|right now)(?![a-z0-9])/

const relativeDays = (today: number): [RegExp, number[], string][] => [
  [/(?<![a-z0-9])(?:open )?today(?![a-z0-9])/, [today], 'today'],
  [/(?<![a-z0-9])(?:open )?tomorrow(?![a-z0-9])/, [(today + 1) % 7], 'tomorrow'],
]

const closesAt = (row: HoursRow) => toMinutes(row.closes_at) + (row.spans_midnight ? MIDNIGHT : 0)

const rowFits = (row: HoursRow, rule: TimeRule | null) => {
  if (!rule) return true
  const opens = toMinutes(row.opens_at)
  if (rule.kind === 'by') return opens <= rule.minutes
  if (rule.kind === 'at') return opens <= rule.minutes && closesAt(row) > rule.minutes
  return rule.kind === 'until' ? closesAt(row) >= rule.minutes : closesAt(row) > rule.minutes
}

const fitsOn = (rows: HoursRow[], day: number, rule: TimeRule | null) =>
  rows.some(row => row.day_of_week === day && rowFits(row, rule))

const matchesHours = ({ days, rule, isNow }: HoursQuery) => (rows: HoursRow[]) => {
  if (isNow && !isOpenNow(rows, pittsburghNow())) return false
  if (days.length > 0) return days.every(day => fitsOn(rows, day, rule))
  return !rule || DAY_NAMES.filter((_, day) => fitsOn(rows, day, rule)).length >= MOST_DAYS
}

const clockLabel = (minutes: number) => {
  if (minutes % MIDNIGHT === 0) return 'midnight'
  const hours = Math.floor((minutes % MIDNIGHT) / 60)
  return formatTime(`${hours}:${String(minutes % 60).padStart(2, '0')}`)
}

const labelFor = ({ dayLabel, rule, isNow }: HoursQuery) =>
  [isNow && 'now', rule && `${rule.kind} ${clockLabel(rule.minutes)}`, dayLabel || (rule && 'most days')]
    .filter(Boolean)
    .join(' ')

export const extractHours = (text: string): { rest: string; match: HoursMatch | null } => {
  let rest = text
  const phrases: string[] = []
  const take = (pattern: RegExp) => {
    const found = rest.match(pattern)
    if (!found) return null
    phrases.push(found[0].trim())
    rest = rest.replace(pattern, ' ')
    return found
  }
  const query: HoursQuery = { days: [], dayLabel: '', rule: null, isNow: Boolean(take(NOW_PATTERN)) }

  if (take(EVERY_DAY_PATTERN)) Object.assign(query, { days: DAY_NAMES.map((_, day) => day), dayLabel: 'every day' })

  for (const [kind, pattern] of RULE_PATTERNS) {
    const found = query.rule ? null : take(pattern)
    if (found) query.rule = { kind, minutes: clockMinutes(kind, found) }
  }
  const today = pittsburghNow().day
  if (!query.rule && take(/(?<![a-z0-9])(?:open )?(?:late )?tonight(?![a-z0-9])/)) {
    Object.assign(query, { days: [today], dayLabel: 'tonight', rule: { kind: 'past', minutes: 18 * 60 } })
  }
  for (const [pattern, rule] of NAMED_RULES) {
    if (!query.rule && take(pattern)) query.rule = rule
  }
  const dayLabels: string[] = query.dayLabel ? [query.dayLabel] : []
  for (const [pattern, days, label] of [...DAY_PATTERNS, ...relativeDays(today)]) {
    if (!take(pattern)) continue
    query.days = [...query.days, ...days]
    dayLabels.push(label)
  }
  query.dayLabel = dayLabels.join(' and ')
  if (phrases.length === 0) query.isNow = Boolean(take(/(?<![a-z0-9])(?:what'?s|whos|who's|anything|anywhere|places?) open(?![a-z0-9])/))

  if (phrases.length === 0) return { rest: text, match: null }
  return { rest, match: { phrases, label: labelFor(query), matches: matchesHours(query) } }
}
