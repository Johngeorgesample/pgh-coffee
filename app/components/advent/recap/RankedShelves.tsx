import Link from 'next/link'
import { Star } from 'lucide-react'
import { useState } from 'react'
import type { Cup } from '@/app/utils/adventRecap'
import ShelvedLid from './ShelvedLid'
import { TITLE } from './styles'

const RATINGS = [5, 4, 3, 2, 1]

const shelvesOf = (cups: Cup[]) =>
  RATINGS.map(rating => ({ rating, shelved: cups.filter(cup => cup.entry.rating === rating) })).filter(({ shelved }) => shelved.length > 0)

const RatingLabel = ({ rating }: { rating: number }) => (
  <p className="flex w-9 shrink-0 items-center gap-1 pb-2 font-serif text-3xl leading-none sm:w-12">
    {rating}
    <Star aria-hidden strokeWidth={0} className="size-4 fill-gray-950" />
    <span className="sr-only">out of 5</span>
  </p>
)

const SelectedCup = ({ cup, href }: { cup: Cup; href: string }) => (
  <div aria-live="polite" className="mt-5 h-24">
    <p className="line-clamp-1 font-serif text-xl sm:text-2xl">
      <Link href={href} className="decoration-2 underline-offset-4 hover:underline">{cup.day.coffee}</Link>
    </p>
    <p className="line-clamp-1 text-sm font-bold">{cup.day.roasterName}</p>
    <p className="mt-1 line-clamp-2 text-sm">{cup.entry.body || cup.entry.tasted.join(', ')}</p>
  </div>
)

export default function RankedShelves({ cups, top, hrefFor }: { cups: Cup[]; top: Cup; hrefFor: (cup: Cup) => string }) {
  const [selected, setSelected] = useState(top)
  return (
    <>
      <p className={TITLE}>How they stacked up</p>
      <p className="mt-1 text-sm">Tap a lid to revisit your notes.</p>
      <ol className="mt-1">
        {shelvesOf(cups).map(({ rating, shelved }) => (
          <li key={rating} className="flex items-end gap-3 border-b-8 border-gray-950 sm:gap-5">
            <RatingLabel rating={rating} />
            <ul className="flex flex-1 flex-wrap gap-x-2 gap-y-3 pt-5 sm:gap-x-3">
              {shelved.map(cup => (
                <ShelvedLid
                  key={cup.day.day}
                  day={cup.day}
                  selected={cup.day.day === selected.day.day}
                  onSelect={() => setSelected(cup)}
                />
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <SelectedCup cup={selected} href={hrefFor(selected)} />
    </>
  )
}
