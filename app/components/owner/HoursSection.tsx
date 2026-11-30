'use client'
import { useEffect, useMemo, useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { DISPLAY_DAYS, formatTime } from '@/app/utils/hours'
import { rememberSavedHours } from '@/app/utils/shopExtras'
import { HoursRange, Week, copyMondayToWeekdays, parseOwnerHours, rowsToWeek, weekToRows } from '@/lib/ownerHours'
import type { ShopHoursPayload } from '@/lib/shopHours'
import { TShop } from '@/types/shop-types'
import { EditableSection, OwnerEditState, input, placeholder } from './OwnerEditing'

const DEFAULT_RANGE: HoursRange = { opens: '08:00', closes: '17:00' }

const setDay = (week: Week, dow: number, ranges: HoursRange[]) => week.map((r, d) => (d === dow ? ranges : r))

const validate = (week: Week) => parseOwnerHours({ hours: weekToRows(week) }).error ?? null

const requestHours = async (uuid: string, init?: RequestInit) => {
  const res = await fetch(`/api/shops/${uuid}/owner/hours`, init)
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error(body?.error ?? 'Could not save your hours')
  return body as ShopHoursPayload
}

const putHours = (uuid: string, week: Week) =>
  requestHours(uuid, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hours: weekToRows(week) }),
  })

const formatRanges = (ranges: HoursRange[]) =>
  ranges.length ? ranges.map(r => `${formatTime(r.opens)} – ${formatTime(r.closes)}`).join(', ') : 'Closed'

function HoursPreview({ week }: { week: Week }) {
  if (week.every(ranges => !ranges.length)) return placeholder('No hours listed')
  return (
    <ul className="space-y-0.5 text-sm text-stone-700">
      {DISPLAY_DAYS.map(({ dow, label }) => (
        <li key={dow} className="flex justify-between">
          <span>{label}</span>
          <span>{formatRanges(week[dow])}</span>
        </li>
      ))}
    </ul>
  )
}

function RangeInputs({ label, range, onChange, onRemove }: {
  label: string
  range: HoursRange
  onChange: (range: HoursRange) => void
  onRemove?: () => void
}) {
  const overnight = range.opens && range.closes && range.closes < range.opens
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <input type="time" aria-label={`${label} opens`} className={input} value={range.opens} onChange={e => onChange({ ...range, opens: e.target.value })} />
      <span className="text-stone-400">–</span>
      <input type="time" aria-label={`${label} closes`} className={input} value={range.closes} onChange={e => onChange({ ...range, closes: e.target.value })} />
      {overnight && <span className="shrink-0 text-xs text-stone-500">next day</span>}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${label} range`} className="shrink-0 text-stone-400">
          <XMarkIcon className="size-4" />
        </button>
      )}
    </div>
  )
}

function DayEditor({ label, ranges, onChange }: { label: string; ranges: HoursRange[]; onChange: (ranges: HoursRange[]) => void }) {
  const closed = !ranges.length
  const update = (i: number, range: HoursRange) => onChange(ranges.map((r, j) => (j === i ? range : r)))
  return (
    <li className="py-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-stone-700">{label}</span>
        <label className="flex items-center gap-1.5 text-xs text-stone-600">
          <input type="checkbox" checked={closed} onChange={() => onChange(closed ? [{ ...DEFAULT_RANGE }] : [])} />
          Closed
        </label>
      </div>
      {ranges.map((range, i) => (
        <RangeInputs
          key={i}
          label={label}
          range={range}
          onChange={r => update(i, r)}
          onRemove={ranges.length > 1 ? () => onChange(ranges.filter((_, j) => j !== i)) : undefined}
        />
      ))}
      {!closed && (
        <button type="button" onClick={() => onChange([...ranges, { ...DEFAULT_RANGE }])} className="mt-1.5 text-xs font-medium text-amber-700">
          Add another range
        </button>
      )}
    </li>
  )
}

function WeekEditor({ week, onChange }: { week: Week; onChange: (week: Week) => void }) {
  return (
    <>
      <button type="button" onClick={() => onChange(copyMondayToWeekdays(week))} className="text-xs font-medium text-amber-700">
        Copy Monday to weekdays
      </button>
      <ul className="divide-y divide-stone-200">
        {DISPLAY_DAYS.map(({ dow, label }) => (
          <DayEditor key={dow} label={label} ranges={week[dow]} onChange={ranges => onChange(setDay(week, dow, ranges))} />
        ))}
      </ul>
    </>
  )
}

const useOwnerHours = (uuid: string) => {
  const [payload, setPayload] = useState<ShopHoursPayload | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    requestHours(uuid).then(setPayload, () => setFailed(true))
  }, [uuid])
  return { payload, setPayload, failed }
}

const UnavailableHours = ({ failed }: { failed: boolean }) => (
  <div className="border-b border-stone-200 px-4 py-5 sm:px-6">
    <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Hours</p>
    {placeholder(failed ? 'Could not load your hours. Reload to try again.' : 'Loading hours…')}
  </div>
)

export default function HoursSection({ shop, edit }: { shop: TShop; edit: OwnerEditState }) {
  const uuid = shop.properties.uuid
  const { payload, setPayload, failed } = useOwnerHours(uuid)
  const week = useMemo(() => rowsToWeek(payload?.hours ?? []), [payload])

  const save = async (value: Week) => {
    const saved = await putHours(uuid, value)
    rememberSavedHours(uuid, saved)
    setPayload(saved)
  }

  if (!payload) return <UnavailableHours failed={failed} />

  return (
    <EditableSection
      field="hours"
      title="Hours"
      shop={shop}
      initial={week}
      edit={edit}
      onSave={save}
      validate={validate}
      preview={<HoursPreview week={week} />}
    >
      {(value, setValue) => <WeekEditor week={value} onChange={setValue} />}
    </EditableSection>
  )
}
