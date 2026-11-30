'use client'
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { PencilSquareIcon } from '@heroicons/react/24/outline'
import { useAnalytics } from '@/hooks/useAnalytics'
import useShopsStore from '@/stores/coffeeShopsStore'
import { AMENITY_GROUPS, getAmenity } from '@/lib/amenities'
import { OWNER_NOTE_MAX, OwnerField } from '@/lib/ownerEdits'
import { TShop } from '@/types/shop-types'

export type OwnerSection = OwnerField | 'hours'

export interface OwnerEditState {
  openSection: OwnerSection | null
  requestOpen: (section: OwnerSection | null) => void
  setDirty: (dirty: boolean) => void
  onSaved: () => void
}

const confirmDiscard = () => window.confirm('Discard your unsaved changes?')

export function useOwnerEditing() {
  const [editing, setEditing] = useState(false)
  const [openSection, setOpenSection] = useState<OwnerSection | null>(null)
  const [saved, setSaved] = useState(false)
  const dirty = useRef(false)

  const guard = useCallback((next: () => void) => {
    if (dirty.current && !confirmDiscard()) return
    dirty.current = false
    next()
  }, [])

  const state: OwnerEditState = {
    openSection,
    requestOpen: section => guard(() => setOpenSection(section)),
    setDirty: d => (dirty.current = d),
    onSaved: () => {
      dirty.current = false
      setOpenSection(null)
      setSaved(true)
    },
  }

  const toggle = () =>
    guard(() => {
      setOpenSection(null)
      setSaved(false)
      setEditing(e => !e)
    })

  return { editing, toggle, saved, state }
}

export function OwnerStrip({ editing, saved, onToggle }: { editing: boolean; saved: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-stone-900 px-4 py-2 text-xs text-white sm:px-6">
      <span>{saved ? 'Saved. Visitors will see this within a few minutes.' : 'You manage this listing'}</span>
      <button type="button" onClick={onToggle} aria-pressed={editing} className="font-semibold text-amber-300">
        {editing ? 'Done' : 'Edit'}
      </button>
    </div>
  )
}

interface SectionProps<T> {
  field: OwnerSection
  title: string
  shop: TShop
  initial: T
  edit: OwnerEditState
  preview: ReactNode
  children: (value: T, setValue: (value: T) => void) => ReactNode
  onSave?: (value: T) => Promise<void>
  validate?: (value: T) => string | null
}

const saveOwnerEdit = async (uuid: string, field: OwnerSection, value: unknown) => {
  const res = await fetch(`/api/shops/${uuid}/owner`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ [field]: value }),
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error(body?.error ?? 'Could not save your changes')
  return body as TShop
}

export function EditableSection<T>({ field, title, shop, initial, edit, preview, children, onSave, validate }: SectionProps<T>) {
  const open = edit.openSection === field
  const [value, setValue] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const plausible = useAnalytics()
  const dirty = JSON.stringify(value) !== JSON.stringify(initial)
  const invalid = open && dirty ? validate?.(value) : null

  useEffect(() => {
    if (!open) {
      setValue(initial)
      setError(null)
    }
  }, [open, initial])

  useEffect(() => {
    if (open) edit.setDirty(dirty)
  }, [open, dirty, edit])

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      if (onSave) await onSave(value)
      else useShopsStore.getState().replaceShop(await saveOwnerEdit(shop.properties.uuid, field, value))
      plausible('OwnerEdit', { props: { field } })
      edit.onSaved()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`border-b border-stone-200 px-4 py-5 sm:px-6 ${open ? 'bg-amber-50/60' : ''}`}>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</p>
        {!open && (
          <button
            type="button"
            onClick={() => edit.requestOpen(field)}
            aria-label={`Edit ${title.toLowerCase()}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-700"
          >
            <PencilSquareIcon className="size-4" /> Edit
          </button>
        )}
      </div>
      {open ? (
        <>
          {children(value, setValue)}
          {(invalid || error) && <p role="alert" className="mt-2 text-sm text-red-600">{invalid || error}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => edit.requestOpen(null)} className="rounded-lg px-3 py-1.5 text-sm text-stone-600">
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving || !!invalid}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </>
      ) : (
        preview
      )}
    </div>
  )
}

export const input =
  'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600'

export const placeholder = (text: string) => <p className="text-sm italic text-stone-400">{text}</p>

export function OwnerNoteSection({ shop, edit }: { shop: TShop; edit: OwnerEditState }) {
  const note = shop.properties.ownerNote ?? ''
  return (
    <EditableSection
      field="owner_note"
      title="Note from you"
      shop={shop}
      initial={note}
      edit={edit}
      preview={note ? <p className="whitespace-pre-line text-sm text-stone-700">{note}</p> : placeholder('Add a short note in your own words')}
    >
      {(value, setValue) => (
        <>
          <textarea
            rows={4}
            maxLength={OWNER_NOTE_MAX}
            aria-label="Note from you"
            className={input}
            value={value}
            onChange={e => setValue(e.target.value)}
          />
          <p className="mt-1 text-right text-xs text-stone-400">
            {value.length} / {OWNER_NOTE_MAX}
          </p>
        </>
      )}
    </EditableSection>
  )
}

export function WebsiteSection({ shop, edit }: { shop: TShop; edit: OwnerEditState }) {
  const website = shop.properties.website ?? ''
  return (
    <EditableSection
      field="website"
      title="Website"
      shop={shop}
      initial={website}
      edit={edit}
      preview={website ? <p className="break-all text-sm text-stone-700">{website}</p> : placeholder('No website listed')}
    >
      {(value, setValue) => (
        <input
          type="url"
          aria-label="Website"
          placeholder="https://"
          className={input}
          value={value}
          onChange={e => setValue(e.target.value)}
        />
      )}
    </EditableSection>
  )
}

const toggleAmenity = (value: string[], key: string, keys: string[], single: boolean) => {
  if (value.includes(key)) return value.filter(a => a !== key)
  return [...(single ? value.filter(a => !keys.includes(a)) : value), key]
}

function AmenityQuestions({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="space-y-4">
      {AMENITY_GROUPS.map(group => (
        <fieldset key={group.label}>
          <legend className="mb-1.5 text-xs font-medium text-stone-600">
            {group.label}
            <span className="ml-1 font-normal text-stone-400">{group.single ? '(pick one)' : '(pick any)'}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {group.keys.map(key => {
              const { label, icon: Icon } = getAmenity(key)!
              const on = value.includes(key)
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange(toggleAmenity(value, key, group.keys, group.single))}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                    on ? 'border-amber-600 bg-amber-50 text-amber-900' : 'border-stone-300 bg-white text-stone-500'
                  }`}
                >
                  <Icon className="size-3.5" />
                  {label}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
    </div>
  )
}

export function AmenitiesSection({ shop, edit }: { shop: TShop; edit: OwnerEditState }) {
  const amenities = (shop.properties.amenities ?? []).filter(a => getAmenity(a))
  return (
    <EditableSection
      field="amenities"
      title="Amenities"
      shop={shop}
      initial={amenities}
      edit={edit}
      preview={
        amenities.length ? (
          <p className="text-sm text-stone-700">{amenities.map(a => getAmenity(a)!.label).join(', ')}</p>
        ) : (
          placeholder('No amenities listed')
        )
      }
    >
      {(value, setValue) => <AmenityQuestions value={value} onChange={setValue} />}
    </EditableSection>
  )
}
