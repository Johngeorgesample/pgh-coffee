import { HoursRow, toMinutes } from '@/app/utils/hours'

export interface HoursRange {
  opens: string
  closes: string
}

export type Week = HoursRange[][]

export interface OwnerHoursInput {
  day_of_week: number
  opens_at: string
  closes_at: string
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export const emptyWeek = (): Week => Array.from({ length: 7 }, () => [])

export const rowsToWeek = (rows: HoursRow[]) => {
  const week = emptyWeek()
  for (const r of rows) week[r.day_of_week].push({ opens: r.opens_at.slice(0, 5), closes: r.closes_at.slice(0, 5) })
  return week
}

export const weekToRows = (week: Week): OwnerHoursInput[] =>
  week.flatMap((ranges, day) => ranges.map(r => ({ day_of_week: day, opens_at: r.opens, closes_at: r.closes })))

export const copyMondayToWeekdays = (week: Week) => week.map((ranges, day) => (day >= 1 && day <= 5 ? week[1].map(r => ({ ...r })) : ranges))

export const toHoursRow = (r: OwnerHoursInput): HoursRow => ({
  day_of_week: r.day_of_week,
  opens_at: `${r.opens_at}:00`,
  closes_at: `${r.closes_at}:00`,
  spans_midnight: toMinutes(r.closes_at) < toMinutes(r.opens_at),
})

const isRow = (r: unknown): r is OwnerHoursInput => {
  const row = r as OwnerHoursInput
  return (
    typeof r === 'object' && r !== null &&
    Number.isInteger(row.day_of_week) && row.day_of_week >= 0 && row.day_of_week <= 6 &&
    TIME.test(String(row.opens_at)) && TIME.test(String(row.closes_at))
  )
}

const end = (r: HoursRow) => (r.spans_midnight ? 24 * 60 : toMinutes(r.closes_at))

const overlapsWithinDay = (rows: HoursRow[]) =>
  rows.some((a, i) =>
    rows.some((b, j) => j > i && a.day_of_week === b.day_of_week && toMinutes(a.opens_at) < end(b) && toMinutes(b.opens_at) < end(a)),
  )

export const parseOwnerHours = (body: unknown) => {
  const hours = (body as { hours?: unknown } | null)?.hours
  if (!Array.isArray(hours) || !hours.every(isRow)) return { error: 'Each range needs a day and HH:MM open and close times' }
  if (!hours.length) return { error: 'Add hours for at least one day' }
  const rows = hours.map(toHoursRow)
  if (rows.some(r => r.opens_at === r.closes_at)) return { error: 'A range must open and close at different times' }
  if (overlapsWithinDay(rows)) return { error: 'Ranges on the same day overlap' }
  return { rows }
}
