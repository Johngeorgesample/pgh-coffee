'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { useAuth } from '@/app/components/AuthProvider'
import { adventCoffeeId, JOURNAL_LIMITS } from '@/data/advent'
import { storageGet, storageSet } from '@/app/utils/storage'
import { useAnalytics } from '@/hooks'
import { useJsonResource } from '@/hooks/useJsonResource'
import SaveCupDialog from './SaveCupDialog'
import Field from './tasting-journal/Field'
import HeardOfRoaster from './tasting-journal/HeardOfRoaster'
import LoggedStamp from './tasting-journal/LoggedStamp'
import OwnNote from './tasting-journal/OwnNote'
import Rating from './tasting-journal/Rating'

const BREW_METHODS = ['Pour-over / V60', 'AeroPress', 'French Press', 'Espresso', 'Drip']

const storageKey = (day: number) => `journal:${adventCoffeeId(day)}`

type Entry = { rating: number; tasted: string[]; method: string; body: string; heard: boolean | null; logged: boolean; pending: boolean }

const EMPTY: Entry = { rating: 0, tasted: [], method: '', body: '', heard: null, logged: false, pending: false }

export type SavedCup = { coffee_id: string; rating: number; tasted: string[]; method: string | null; body: string | null; heard_of_roaster: boolean | null }

const fromSaved = (cup: SavedCup) => ({ rating: cup.rating, tasted: cup.tasted, method: cup.method ?? '', body: cup.body ?? '', heard: cup.heard_of_roaster ?? null, logged: true, pending: false })

const putCup = ({ rating, tasted, method, body, heard }: Entry, day: number) =>
  fetch(`/api/journal/${adventCoffeeId(day)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating, tasted, method, body, heard_of_roaster: heard }),
  })
    .then(res => res.ok)
    .catch(() => false)

const readEntry = (day: number) => {
  try {
    return { ...EMPTY, ...JSON.parse(storageGet(storageKey(day)) ?? '{}') } as Entry
  } catch {
    return EMPTY
  }
}

const press = 'transition-[transform,box-shadow,background-color] duration-150 ease-out active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'

const Chip = ({ on, ...props }: { on: boolean } & React.ComponentProps<'button'>) => (
  <button
    type="button"
    aria-pressed={on}
    className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-gray-950 px-3.5 text-sm font-bold text-gray-950 ${press} ${
      on ? 'bg-yellow-300 shadow-[2px_2px_0_#030712]' : 'bg-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-yellow-100'
    }`}
    {...props}
  />
)

const cupProps = (day: number, entry: Entry, via: string) => ({
  jar: day,
  via,
  rating: entry.rating,
  method: entry.method || 'none',
  tasted: entry.tasted.length,
  wroteNotes: entry.body.trim() !== '',
  heard: entry.heard ?? 'unanswered',
})

const saveLabel = (entry: Entry) => (entry.rating ? 'Save tasting note' : 'Pick a rating to save')

const saveClass = `disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-gray-950 px-5 text-xs font-bold uppercase tracking-widest text-gray-950 shadow-[3px_3px_0_#030712] ${press}`

export default function TastingJournal({ day, step, notes, returnTo }: { day: number; step: number; notes: string[]; returnTo: string }) {
  const { user } = useAuth()
  const [entry, setEntry] = useState(EMPTY)
  const [savedLoadTarget, setSavedLoadTarget] = useState<{ day: number; userId: string } | null>(null)
  const [justSaved, setJustSaved] = useState(false)
  const [justTicked, setJustTicked] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const confirmationSent = useRef(false)
  const [failed, setFailed] = useState(false)
  const track = useAnalytics()
  const triedPendingDay = useRef<number | null>(null)
  const editedDay = useRef<number | null>(null)
  const activeDayRef = useRef<number | null>(day)
  const userId = user?.id

  useEffect(() => {
    activeDayRef.current = day
    return () => {
      activeDayRef.current = null
    }
  }, [day])

  const write = useCallback((patch: Partial<Entry>) => {
    setEntry(prev => {
      const next = { ...prev, ...patch }
      storageSet(storageKey(day), JSON.stringify(next))
      return next
    })
  }, [day])

  // The draft is kept for signed-out visitors too, so the sign-up round trip
  // the CTA sends them on doesn't throw away the cup they just scored.
  useEffect(() => {
    const local = readEntry(day)
    editedDay.current = null
    setEntry(local)
    setSavedLoadTarget(userId && !local.pending ? { day, userId } : null)
  }, [day, userId])

  const shouldLoadSaved = savedLoadTarget?.day === day && savedLoadTarget?.userId === userId
  const { data: savedCups } = useJsonResource<SavedCup[]>(shouldLoadSaved ? '/api/journal' : null, { key: userId })

  useEffect(() => {
    if (!shouldLoadSaved || !Array.isArray(savedCups) || editedDay.current === day) return
    const saved = savedCups.find(cup => cup.coffee_id === adventCoffeeId(day))
    if (saved) write(fromSaved(saved))
  }, [shouldLoadSaved, savedCups, day, write])

  const set = (patch: Partial<Entry>) => {
    editedDay.current = day
    setJustSaved(false)
    setFailed(false)
    write({ ...patch, logged: false })
  }

  const saveCup = useCallback(async (snapshot: Entry, targetDay: number, via: string) => {
    const ok = await putCup(snapshot, targetDay)
    if (activeDayRef.current !== targetDay) {
      if (ok) {
        storageSet(storageKey(targetDay), JSON.stringify({ ...snapshot, logged: true, pending: false }))
        track('AdventCupSaved', { props: cupProps(targetDay, snapshot, via) })
      }
      return
    }
    setFailed(!ok)
    if (!ok) return
    track('AdventCupSaved', { props: cupProps(targetDay, snapshot, via) })
    setJustSaved(true)
    write({ logged: true, pending: false })
  }, [track, write])

  const saveFromButton = () => {
    if (!entry.logged) void saveCup(entry, day, 'button')
  }

  const askToSave = () => {
    track('AdventSavePrompted', { props: { jar: day } })
    write({ pending: true })
    setAsking(true)
  }

  useEffect(() => {
    if (!userId || !entry.pending || triedPendingDay.current === day) return
    triedPendingDay.current = day
    track('AdventSaveAuthCompleted', { props: { jar: day } })
    void saveCup(entry, day, 'auth')
  }, [userId, entry, day, track, saveCup])

  const toggleTasted = (note: string) => {
    setJustTicked(note)
    set({ tasted: entry.tasted.includes(note) ? entry.tasted.filter(n => n !== note) : [...entry.tasted, note] })
  }

  const addOwnNote = (note: string) => {
    if (!note || entry.tasted.includes(note) || entry.tasted.length >= JOURNAL_LIMITS.tasted) return
    setJustTicked(note)
    set({ tasted: [...entry.tasted, note] })
  }

  return (
    <div className="relative rounded-2xl border-4 border-gray-950 bg-white shadow-[6px_6px_0_#030712]">
      {entry.logged && <LoggedStamp step={step} justSaved={justSaved} />}
      <div className="flex flex-col gap-7 p-5 sm:p-7">
        <Rating value={entry.rating} onChange={rating => set({ rating })} />

        <Field label="Did you taste these?">
          <div className="flex flex-wrap gap-2">
            {[...notes, ...entry.tasted.filter(n => !notes.includes(n))].map(note => (
              <Chip key={note} on={entry.tasted.includes(note)} onClick={() => toggleTasted(note)}>
                {entry.tasted.includes(note) && (
                  <Check className={`size-4 ${note === justTicked ? 'animate-pop motion-reduce:animate-none' : ''}`} strokeWidth={3} />
                )}
                {note}
              </Chip>
            ))}
            <OwnNote onAdd={addOwnNote} />
          </div>
        </Field>

        <Field label="Brewed with">
          <div className="flex flex-wrap gap-2">
            {BREW_METHODS.map(method => (
              <Chip key={method} on={entry.method === method} onClick={() => set({ method: entry.method === method ? '' : method })}>
                {method}
              </Chip>
            ))}
          </div>
        </Field>

        <HeardOfRoaster value={entry.heard} onChange={heard => set({ heard })} />

        <Field label="Personal notes">
          <textarea
            rows={3}
            maxLength={JOURNAL_LIMITS.body}
            value={entry.body}
            onChange={e => set({ body: e.target.value })}
            aria-label="Personal notes"
            placeholder="e.g., ground at 14 clicks on Comandante, bright juicy apple finish with pleasant acidity…"
            className="w-full rounded-lg border-2 border-gray-950 p-3 text-gray-950 placeholder:text-gray-400 outline-none focus:border-gray-950 focus:bg-yellow-50 focus:ring-0"
          />
        </Field>
      </div>

      <div className="border-t-4 border-gray-950 p-4">
        {user ? (
          <button type="button" onClick={saveFromButton} disabled={!entry.rating} className={`${saveClass} ${entry.logged ? 'bg-white' : 'bg-yellow-300'}`}>
            {entry.logged && <Check className={`size-4 ${justSaved ? 'animate-stamp motion-reduce:animate-none' : ''}`} strokeWidth={3} />}
            {entry.logged ? 'Saved' : saveLabel(entry)}
          </button>
        ) : (
          <button type="button" onClick={askToSave} disabled={!entry.rating} className={`${saveClass} bg-yellow-300`}>
            {saveLabel(entry)}
          </button>
        )}
        {failed && (
          <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
            Couldn’t save your cup. Try again.
          </p>
        )}
        <SaveCupDialog
          open={asking}
          onClose={() => {
            if (!confirmationSent.current) write({ pending: false })
            setAsking(false)
          }}
          onSaved={() => setAsking(false)}
          onConfirmationSent={() => (confirmationSent.current = true)}
          day={day}
          returnTo={returnTo}
          draft={{
            rating: entry.rating,
            method: entry.method,
            tastedCount: entry.tasted.length,
            hasNotes: entry.body.trim() !== '',
          }}
        />
      </div>
    </div>
  )
}
