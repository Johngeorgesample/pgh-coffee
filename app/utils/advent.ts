import { ADVENT_DAYS, ADVENT_YEAR } from '@/data/advent'

// Only canonical '1'..'25' resolve, so each day has exactly one URL and
// '/advent/07' does not become a duplicate of '/advent/7'.
export const parseDayParam = (raw: string) => {
  const day = Number(raw)
  return Number.isInteger(day) && day >= 1 && day <= ADVENT_DAYS && String(day) === raw ? day : null
}

const pittsburghDate = (now: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now).split('-').map(Number)

export const daysOpen = (now: Date) => {
  const [year, month, day] = pittsburghDate(now)
  if (year !== ADVENT_YEAR) return year < ADVENT_YEAR ? 0 : ADVENT_DAYS
  return month < 12 ? 0 : Math.min(day, ADVENT_DAYS)
}

export const daysUntilOpening = (now: Date) => {
  const [year, month, day] = pittsburghDate(now)
  return Math.round((Date.UTC(ADVENT_YEAR, 11, 1) - Date.UTC(year, month - 1, day)) / 86_400_000)
}

const LAST_DAY_OFFSET = -(ADVENT_DAYS - 1)

export const adventTeaser = (now: Date) => {
  const until = daysUntilOpening(now)
  if (until < LAST_DAY_OFFSET) return null
  if (until > 1) return `Opens in ${until} days`
  if (until === 1) return 'Opens tomorrow'
  return `Day ${daysOpen(now)} is open`
}

export const PREVIEW_PARAM = 'preview'

export const devDayDate = (search: string) => {
  const day = parseDayParam(new URLSearchParams(search).get(PREVIEW_PARAM) ?? '')
  return day ? new Date(`${ADVENT_YEAR}-12-${String(day).padStart(2, '0')}T12:00:00-05:00`) : null
}

export const currentDate = () => devDayDate(window.location.search) ?? new Date()

export const openTiming = (step: number, open: number) => (step === open ? 'today' : step < open ? 'catchup' : 'early')

const AGTRON_DARK = 40
const AGTRON_LIGHT = 100

export const agtronPercent = (agtron: number) =>
  Math.min(1, Math.max(0, (agtron - AGTRON_DARK) / (AGTRON_LIGHT - AGTRON_DARK)))

export const beanShade = (agtron: number) =>
  `color-mix(in oklab, #e6c48f ${Math.round(agtronPercent(agtron) * 100)}%, #2a1608)`

export const splitMarked = (text: string) =>
  text.split(/\[([^\]]+)\]/).map((part, i) => ({ text: part, marked: i % 2 === 1 }))

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])
const YOUTUBE_PATH_PREFIXES = new Set(['embed', 'shorts', 'live'])
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

export const youtubeVideoId = (raw: string): string | null => {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase()
  const segments = url.pathname.split('/').filter(Boolean)
  let id: string | null = null
  if (host === 'youtu.be') {
    id = segments[0] ?? null
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v')
    else if (YOUTUBE_PATH_PREFIXES.has(segments[0])) id = segments[1] ?? null
  }
  return id && YOUTUBE_ID.test(id) ? id : null
}
