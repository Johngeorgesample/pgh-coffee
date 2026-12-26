import Link from 'next/link'
import { Star } from 'lucide-react'
import { useState } from 'react'
import type { Cup } from '@/app/utils/adventRecap'
import { KICKER } from './styles'

const RATINGS = [5, 4, 3, 2, 1]

const rowsOf = (cups: Cup[]) =>
  RATINGS.map(rating => ({ rating, rated: cups.filter(cup => cup.entry.rating === rating) })).filter(({ rated }) => rated.length > 0)

const RatingLabel = ({ rating }: { rating: number }) => (
  <p className="flex w-14 shrink-0 items-center gap-1 self-start text-4xl leading-none font-bold sm:w-20 sm:gap-1.5 sm:text-5xl">
    {rating}
    <Star aria-hidden strokeWidth={0} className="size-6 fill-gray-950 sm:size-7" />
    <span className="sr-only">out of 5</span>
  </p>
)

type TRowProps = { rating: number; cups: Cup[]; selected: Cup; onSelect: (cup: Cup) => void }

const Row = ({ rating, cups, selected, onSelect }: TRowProps) => (
  <li className="flex items-center gap-3 border-t-4 border-gray-950 py-2.5 sm:gap-4 sm:py-3">
    <RatingLabel rating={rating} />
    <ul className="text-sm leading-snug sm:text-base sm:leading-relaxed">
      {cups.map((cup, i) => (
        <li key={cup.day.day} className="inline">
          <button
            type="button"
            aria-pressed={cup.day.day === selected.day.day}
            onClick={() => onSelect(cup)}
            className="inline text-left font-semibold decoration-2 underline-offset-4 hover:underline aria-pressed:bg-yellow-300"
          >
            {cup.day.roasterName}{i < cups.length - 1 && ','}
          </button>{' '}
        </li>
      ))}
    </ul>
  </li>
)

const Notes = ({ cup, href }: { cup: Cup; href: string }) => (
  <div aria-live="polite" className="mt-3 h-30 bg-yellow-300 px-4 py-3 sm:mt-4 sm:h-32 sm:px-5 sm:py-4">
    <p className="line-clamp-1 font-serif text-xl leading-tight sm:text-2xl">
      <Link href={href} className="decoration-2 underline-offset-4 hover:underline">{cup.day.coffee}</Link>
    </p>
    <p className="line-clamp-1 text-sm font-bold">{cup.day.roasterName}</p>
    <p className="mt-2 line-clamp-2 text-sm">{cup.entry.body || cup.entry.tasted.join(', ')}</p>
  </div>
)

export default function RatingsTable({ cups, top, hrefFor }: { cups: Cup[]; top: Cup; hrefFor: (cup: Cup) => string }) {
  const [selected, setSelected] = useState(top)
  return (
    <>
      <div>
        <p className={KICKER}>How they stacked up</p>
        <p className="mt-1 text-sm">Tap a roaster to revisit your notes.</p>
      </div>
      <div>
        <ol>
          {rowsOf(cups).map(({ rating, rated }) => (
            <Row key={rating} rating={rating} cups={rated} selected={selected} onSelect={setSelected} />
          ))}
        </ol>
        <Notes cup={selected} href={hrefFor(selected)} />
      </div>
    </>
  )
}
