import { formatTime, isOpenNow, pittsburghNow, toMinutes, type HoursRow } from '@/app/utils/hours'
import { DAY, NEGATIONS } from '@/app/utils/searchText'
import { collapseWhitespace } from '@/app/utils/utils'

type RuleKind = 'until' | 'past' | 'by' | 'at' | 'closesBy' | 'closesAt' | 'allDay'
type TimeRule = { kind: RuleKind; minutes: number }
type HoursQuery = { days: number[]; dayLabel: string; rule: TimeRule | null; isNow: boolean; phrases: string[] }
export type HoursMatch = {
  phrase: string
  label: string
  isNegated: boolean
  matches: (rows: HoursRow[]) => boolean
  rulesOut: (rows: HoursRow[]) => boolean
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const EVERY_DAY = DAY_NAMES.map((_, day) => day)
const MOST_DAYS = 4
const NOON = 12 * 60
const MIDNIGHT = 24 * 60
const ALL_DAY = MIDNIGHT - 1

export const HOURS_WORDS = [
  ...DAY_NAMES.flatMap(name => [name.toLowerCase(), `${name.toLowerCase()}s`]),
  ...'today tonight tomorrow weekend weekends weekday weekdays midnight evening evenings night early late hours closed closes'.split(' '),
]

const TIME = String.raw`(?:(2[0-3]|1\d|0?[1-9])(?::(\d\d))?\s*([ap])?\.?(?:m\b\.?)?|(midnight|noon))(?![a-z0-9])`
const CLOSES = 'clos(?:es?|ed|ing)'
const timePattern = (words: string) =>
  new RegExp(String.raw`(?<![a-z0-9])(?:(?:is |are |stays? |thats )*open(?:s|ed)? )?(?:${words}) ${TIME}`)

const RULE_PATTERNS: [RuleKind, RegExp][] = [
  ['closesBy', timePattern(`${CLOSES} (?:by|before)`)],
  ['closesAt', timePattern(`${CLOSES} (?:at|around)`)],
  ['until', timePattern('until|till|til|to')],
  ['past', timePattern(`(?:${CLOSES} )?(?:past|after|later than)`)],
  ['by', timePattern('by|before|earlier than')],
  ['at', timePattern('at|around')],
  ['at', new RegExp(String.raw`(?<![a-z0-9])open ${TIME}`)],
  ['at', /(?<![a-z0-9])(1[0-2]|0?[1-9])(?::(\d\d))?\s*([ap])\.?m\b\.?/],
]

const ALL_DAY_PATTERN = /(?<![a-z0-9])(?:open )?(?:24 ?(?:hours?|hrs?|7)(?: a day)?|around the clock)(?![a-z0-9])/

const defaultsToMorning = (kind: RuleKind, hour: number) => kind === 'by' || (kind === 'at' && hour >= 5 && hour <= 11)

const hourOfDay = (kind: RuleKind, hour: number, meridiem: string | undefined, isEvening: boolean) => {
  if (hour > 12) return hour
  const isMorning = meridiem ? meridiem === 'a' : !isEvening && defaultsToMorning(kind, hour)
  return (hour % 12) + (isMorning ? 0 : 12)
}

const runsPastMidnight = (kind: RuleKind, minutes: number) => {
  if (kind === 'at') return minutes === 0
  return kind !== 'by' && minutes < 5 * 60
}

const clockMinutes = (kind: RuleKind, [, hour, minute, meridiem, word]: RegExpMatchArray, isEvening: boolean) => {
  if (word) return word === 'noon' ? NOON : MIDNIGHT
  const minutes = hourOfDay(kind, Number(hour), meridiem, isEvening) * 60 + Number(minute ?? 0)
  return runsPastMidnight(kind, minutes) ? minutes + MIDNIGHT : minutes
}

const EVENING: TimeRule = { kind: 'past', minutes: 18 * 60 }

const NAMED_RULES: [RegExp, TimeRule][] = [
  [/(?<![a-z0-9])(?:(?:(?:stays? )?open|clos(?:es?|ing)) )?(?:late at night|late night|later|late)(?![a-z0-9])/, { kind: 'past', minutes: 20 * 60 }],
  [/(?<![a-z0-9])(?:(?:stays? )?open )?(?:in the |at |after )?(?:evenings?|night|nights|work hours|dinner)(?![a-z0-9])/, EVENING],
  [/(?<![a-z0-9])(?:open )?after work(?![a-z0-9])/, EVENING],
  [/(?<![a-z0-9])(?<!clos(?:es?|ing) )(?:opens? )?(?:before work|early morning|early)(?![a-z0-9])/, { kind: 'by', minutes: 6 * 60 + 30 }],
]

const RANGE_PATTERN = new RegExp(`(?<![a-z0-9])(?:open )?(?:on |from )?(${DAY}) (?:to|thru|through) (${DAY})(?![a-z0-9])`)

const dayNumber = (word: string) => DAY_NAMES.findIndex(name => name.toLowerCase().startsWith(word.slice(0, 3)))

const daysBetween = (first: number, last: number) => EVERY_DAY.slice(0, ((last - first + 7) % 7) + 1).map(offset => (first + offset) % 7)

const DAY_PATTERNS: [RegExp, number[], string][] = [
  [/(?<![a-z0-9])(?:open )?(?:on )?(?:the )?weekends?(?![a-z0-9])/, [6, 0], 'on weekends'],
  [/(?<![a-z0-9])(?:open )?(?:on )?weekdays?(?![a-z0-9])/, [1, 2, 3, 4, 5], 'on weekdays'],
]

const CLEAR_SHORT_DAYS: Record<number, string> = { 2: 'tues', 3: 'weds', 4: 'thurs?' }

const NAMED_DAYS = DAY_NAMES.map((name, day) => {
  const long = name.toLowerCase()
  const short = long.slice(0, 3)
  return {
    day,
    label: `on ${name}s`,
    strict: new RegExp(`(?<![a-z0-9])(?:(?:open )?(?:on )?(?:${long}s?|${CLEAR_SHORT_DAYS[day] ?? long})|(?:open |on )${short})(?![a-z0-9])`),
    loose: new RegExp(`(?<![a-z0-9])(?:open )?(?:on )?${short}(?![a-z0-9])`),
  }
})

const EVERY_DAY_PATTERN = /(?<![a-z0-9])(?:open )?(?:every day|(?:7|seven) days(?: a week)?)(?![a-z0-9])/

const NOW_PATTERN = /(?<![a-z0-9])(?:(?:currently |thats |is )?open (?:right now|now|currently)|currently open|right now)(?![a-z0-9])/

const WHATS_OPEN_PATTERN = /(?<![a-z0-9])(?:what'?s|whos|who's|anything|anywhere|places?) open(?![a-z0-9])/

const relativeDays = (today: number): [RegExp, number[], string][] => [
  [/(?<![a-z0-9])(?:open )?today(?![a-z0-9])/, [today], 'today'],
  [/(?<![a-z0-9])(?:open )?tonight(?![a-z0-9])/, [today], 'tonight'],
  [/(?<![a-z0-9])(?:open )?tomorrow(?![a-z0-9])/, [(today + 1) % 7], 'tomorrow'],
]

const closesAt = (row: HoursRow) => toMinutes(row.closes_at) + (row.spans_midnight ? MIDNIGHT : 0)

const rowFits = (row: HoursRow, { kind, minutes }: TimeRule) => {
  if (kind === 'by') return toMinutes(row.opens_at) <= minutes
  if (kind === 'closesBy') return closesAt(row) <= minutes
  if (kind === 'closesAt') return closesAt(row) === minutes
  if (kind === 'allDay') return closesAt(row) - toMinutes(row.opens_at) >= ALL_DAY
  return kind === 'until' ? closesAt(row) >= minutes : closesAt(row) > minutes
}

const isOpenAt = (rows: HoursRow[], day: number, minutes: number) =>
  isOpenNow(rows, { day: (day + Math.floor(minutes / MIDNIGHT)) % 7, minutes: minutes % MIDNIGHT })

const fitsOn = (rows: HoursRow[], day: number, rule: TimeRule | null) => {
  if (rule?.kind === 'at') return isOpenAt(rows, day, rule.minutes)
  return rows.some(row => row.day_of_week === day && (!rule || rowFits(row, rule)))
}

const matchesHours = ({ days, rule, isNow }: HoursQuery) => (rows: HoursRow[]) => {
  if (isNow && !isOpenNow(rows, pittsburghNow())) return false
  if (days.length > 0) return days.every(day => fitsOn(rows, day, rule))
  return !rule || EVERY_DAY.filter(day => fitsOn(rows, day, rule)).length >= MOST_DAYS
}

const rulesOutHours = (query: HoursQuery) => (rows: HoursRow[]) => {
  if (rows.length === 0) return false
  if (query.isNow || query.days.length === 0) return !matchesHours(query)(rows)
  return !query.days.some(day => fitsOn(rows, day, query.rule))
}

const clockLabel = (minutes: number) => {
  if (minutes % MIDNIGHT === 0) return 'midnight'
  const hours = Math.floor((minutes % MIDNIGHT) / 60)
  return formatTime(`${hours}:${String(minutes % 60).padStart(2, '0')}`)
}

const ruleLabel = ({ kind, minutes }: TimeRule) => {
  if (kind === 'allDay') return 'open 24 hours'
  const verb = { closesBy: 'closing by', closesAt: 'closing at' }[kind as 'closesBy' | 'closesAt'] ?? `open ${kind}`
  return `${verb} ${clockLabel(minutes)}`
}

const labelFor = ({ dayLabel, rule, isNow }: HoursQuery) =>
  [isNow && 'open now', rule && ruleLabel(rule), !isNow && !rule && 'open', dayLabel || (rule && 'most days')]
    .filter(Boolean)
    .join(' ')

const readHours = (text: string, allowsShortDays: boolean): { text: string; query: HoursQuery } | null => {
  let rest = text
  const phrases: string[] = []
  const days: number[] = []
  const dayLabels: string[] = []
  const take = (pattern: RegExp) => {
    const found = rest.match(pattern)
    if (!found) return null
    phrases.push(found[0].trim())
    rest = rest.replace(pattern, ' ¤ ')
    return found
  }
  const addDays = (added: number[], label: string) => {
    days.push(...added)
    dayLabels.push(label)
  }

  const isEvening = /(?<![a-z])(?:tonight|nights?|evenings?)(?![a-z])/.test(text)
  let isNow = Boolean(take(NOW_PATTERN))
  let rule: TimeRule | null = take(ALL_DAY_PATTERN) ? { kind: 'allDay', minutes: 0 } : null

  if (take(EVERY_DAY_PATTERN)) addDays(EVERY_DAY, 'every day')
  const range = take(RANGE_PATTERN)
  if (range) {
    const [first, last] = [dayNumber(range[1]), dayNumber(range[2])]
    addDays(daysBetween(first, last), `${DAY_NAMES[first]} to ${DAY_NAMES[last]}`)
  }
  for (const [kind, pattern] of RULE_PATTERNS) {
    const found = rule ? null : take(pattern)
    if (found) rule = { kind, minutes: clockMinutes(kind, found, isEvening) }
  }
  for (const [pattern, namedRule] of NAMED_RULES) {
    if (take(pattern)) rule ??= namedRule
  }
  for (const [pattern, patternDays, label] of [...DAY_PATTERNS, ...relativeDays(pittsburghNow().day)]) {
    if (take(pattern)) addDays(patternDays, label)
  }
  for (const { strict, day, label } of NAMED_DAYS) {
    if (take(strict)) addDays([day], label)
  }
  for (const { loose, day, label } of NAMED_DAYS) {
    if ((allowsShortDays || phrases.length > 0) && take(loose)) addDays([day], label)
  }
  if (dayLabels.includes('tonight') && !isNow) rule ??= EVENING
  if (phrases.length === 0) isNow = Boolean(take(WHATS_OPEN_PATTERN))
  if (phrases.length === 0) return null
  return { text: rest, query: { days, dayLabel: dayLabels.join(' and '), rule, isNow, phrases } }
}

const CONNECTORS = new RegExp(`(?<![a-z0-9'])(or|closed(?! (?:by|before|at|past|after) )|${NEGATIONS.join('|')})(?![a-z0-9'])`)

const sharedRule = (own: HoursQuery, neighbours: (HoursQuery | undefined)[]) =>
  own.rule || own.isNow || own.days.length === 0
    ? own.rule
    : (neighbours.find(other => other?.rule && other.days.length > 0)?.rule ?? null)

const EXCEPTIONS = ['except', 'excluding', 'besides', 'not']

const withoutDays = ({ days, dayLabel }: HoursQuery, exception: HoursQuery | undefined) =>
  dayLabel === 'every day' && exception ? days.filter(day => !exception.days.includes(day)) : days

export const extractHours = (text: string): { text: string; matches: HoursMatch[] } => {
  const parts = text.split(CONNECTORS)
  const isClosed = (index: number) => parts[index - 1] === 'closed'
  const read = (allowsShortDays: boolean) =>
    parts.map((part, index) => {
      if (index % 2 === 1) return null
      return readHours(isClosed(index) ? `open ${part.trim()}` : part, allowsShortDays || isClosed(index))
    })
  const readings = read(read(false).some(Boolean))
  const matches: HoursMatch[] = []

  const rebuilt = parts.map((part, index) => {
    if (part === 'closed') return readings[index + 1] ? '' : part
    const reading = readings[index]
    if (!reading) return part
    const alternatives = [index - 1, index + 1].filter(at => parts[at] === 'or').map(at => readings[at < index ? at - 1 : at + 1]?.query)
    const exception = EXCEPTIONS.includes(parts[index + 1]) ? readings[index + 2]?.query : undefined
    const query = {
      ...reading.query,
      days: withoutDays(reading.query, exception),
      rule: sharedRule(reading.query, alternatives),
    }
    matches.push({
      phrase: query.phrases.join(' '),
      label: labelFor(query),
      isNegated: isClosed(index),
      matches: matchesHours(query),
      rulesOut: rulesOutHours(query),
    })
    return reading.text.replace('¤', `§${matches.length - 1}`).replace(/¤/g, ' ')
  })
  return { text: collapseWhitespace(rebuilt.join(' ')), matches }
}
