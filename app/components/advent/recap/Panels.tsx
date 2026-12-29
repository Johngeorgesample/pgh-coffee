import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ReactNode, useRef, useState } from 'react'
import { PRESS } from '@/app/components/advent/ui'
import type { Cup, recapOf } from '@/app/utils/adventRecap'
import CupsLogged from './CupsLogged'
import NewRoasters from './NewRoasters'
import NextStops from './NextStops'
import Palate from './Palate'
import RatingsTable from './RatingsTable'
import TopCups from './TopCups'

type Props = { cups: Cup[]; recap: ReturnType<typeof recapOf>; hrefFor: (cup: Cup) => string }
type Panel = { label: string; className: string; body: ReactNode }

const ROUND = `flex size-12 items-center justify-center rounded-full border-2 border-gray-950 bg-yellow-300 text-gray-950 shadow-[2px_2px_0_#030712] disabled:opacity-30 ${PRESS}`

const PAD = 'justify-between gap-6 p-6 sm:p-10'

const panelsFor = ({ cups, recap: { top, palate, newRoasters, next }, hrefFor }: Props): Panel[] => [
  { label: 'Cups logged', className: 'bg-gray-950 text-white', body: <CupsLogged count={cups.length} /> },
  { label: top.length === 1 ? 'Top cup' : 'Top cups', className: `bg-white ${PAD}`, body: <TopCups cups={top} hrefFor={hrefFor} /> },
  ...(palate.length ? [{ label: 'Tasting notes', className: `bg-yellow-300 ${PAD}`, body: <Palate notes={palate} /> }] : []),
  ...(newRoasters.length ? [{ label: 'New roasters', className: `bg-gray-950 text-white ${PAD}`, body: <NewRoasters names={newRoasters} /> }] : []),
  { label: 'How they stacked up', className: `bg-white ${PAD}`, body: <RatingsTable cups={cups} top={top[0]} hrefFor={hrefFor} /> },
  ...(next.length ? [{ label: 'Where to go next', className: `bg-yellow-300 ${PAD}`, body: <NextStops cups={next} /> }] : []),
]

const useStrip = () => {
  const ref = useRef<HTMLOListElement>(null)
  const [index, setIndex] = useState(0)
  const onScroll = () => ref.current && setIndex(Math.round(ref.current.scrollLeft / ref.current.clientWidth))
  const goTo = (i: number) => ref.current?.scrollTo({ left: i * ref.current.clientWidth })
  return { ref, index, onScroll, goTo }
}

const Controls = ({ labels, index, goTo }: { labels: string[]; index: number; goTo: (i: number) => void }) => (
  <div className="mt-5 flex items-center gap-4">
    <button type="button" aria-label="Previous" disabled={index === 0} onClick={() => goTo(index - 1)} className={ROUND}>
      <ArrowLeft aria-hidden className="size-5" strokeWidth={2.5} />
    </button>
    <div className="flex flex-1 gap-1.5">
      {labels.map((label, i) => (
        <button key={label} type="button" aria-label={label} aria-current={i === index} onClick={() => goTo(i)} className="group flex-1 py-4">
          <span className={`block h-2 rounded-full border-2 border-gray-950 ${i <= index ? 'bg-gray-950' : 'bg-white group-hover:bg-yellow-300'}`} />
        </button>
      ))}
    </div>
    <button type="button" aria-label="Next" disabled={index === labels.length - 1} onClick={() => goTo(index + 1)} className={ROUND}>
      <ArrowRight aria-hidden className="size-5" strokeWidth={2.5} />
    </button>
  </div>
)

export default function Panels(props: Props) {
  const panels = panelsFor(props)
  const { ref, index, onScroll, goTo } = useStrip()
  return (
    <section aria-labelledby="advent-recap" className="mt-10 text-gray-950">
      <h3 id="advent-recap" className="sr-only">That&rsquo;s the box</h3>
      <div className="overflow-hidden rounded-2xl border-4 border-gray-950 shadow-[6px_6px_0_#030712]">
        <ol
          ref={ref}
          onScroll={onScroll}
          className="relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth"
        >
          {panels.map(({ label, className, body }) => (
            <li key={label} className={`@container relative flex min-h-[34rem] w-full shrink-0 snap-start snap-always flex-col overflow-hidden ${className}`}>
              {body}
            </li>
          ))}
        </ol>
      </div>
      <Controls labels={panels.map(({ label }) => label)} index={index} goTo={goTo} />
    </section>
  )
}
