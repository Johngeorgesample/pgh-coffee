import { useState } from 'react'
import LockedLid from '@/app/components/advent/sealed-jars/LockedLid'
import { Align, POPOVER_ALIGN, alignFor } from '@/app/components/advent/sealed-jars/align'
import { EASE } from '@/app/components/advent/ui'
import type { AdventDay } from '@/data/advent'
import { RISE } from './styles'

const Preview = ({ day, align }: { day: AdventDay; align: Align }) => (
  <span
    aria-hidden
    className={`pointer-events-none absolute bottom-full z-30 mb-3 hidden w-max max-w-48 rounded-lg border-2 border-gray-950 bg-white px-3 py-2 shadow-[3px_3px_0_#030712] group-hover:block group-has-[:focus-visible]:block ${RISE} ${POPOVER_ALIGN[align]}`}
  >
    <span className="block text-[10px] leading-tight font-bold tracking-[0.15em] uppercase">{day.roasterName}</span>
    <span className="mt-0.5 block font-serif text-base leading-tight">{day.coffee}</span>
  </span>
)

type TShelvedLidProps = { day: AdventDay; selected: boolean; onSelect: () => void }

export default function ShelvedLid({ day, selected, onSelect }: TShelvedLidProps) {
  const [align, setAlign] = useState<Align>('center')
  const realign = ({ currentTarget }: { currentTarget: HTMLElement }) => setAlign(alignFor(currentTarget))
  return (
    <li className="group relative w-10 sm:w-14">
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`Jar ${day.day}, ${day.coffee}, ${day.roasterName}`}
        onPointerEnter={realign}
        onFocus={realign}
        onClick={onSelect}
        className={`block w-full rounded-full outline-offset-4 transition-transform duration-200 ${EASE} active:scale-[0.97] motion-reduce:transition-none ${selected ? '-translate-y-2 -rotate-12' : ''}`}
      >
        <LockedLid jar={day.day} className="shadow-none!" />
      </button>
      <Preview day={day} align={align} />
    </li>
  )
}
