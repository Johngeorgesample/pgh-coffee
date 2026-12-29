import Link from 'next/link'
import TrackedLink from '@/app/components/advent/TrackedLink'
import type { Cup } from '@/app/utils/adventRecap'
import { KICKER } from './styles'

const RoasterName = ({ day }: Pick<Cup, 'day'>) =>
  day.roasterSlug ? (
    <TrackedLink
      href={`/roasters/${day.roasterSlug}`}
      event="AdventRoasterClicked"
      eventProps={{ roaster: day.roasterSlug, from: 'recapTopCup' }}
      className="font-bold underline decoration-2 underline-offset-4"
    >
      {day.roasterName}
    </TrackedLink>
  ) : (
    <span className="font-bold">{day.roasterName}</span>
  )

const sizeFor = (count: number) => {
  if (count === 1) return 'text-[min(15cqw,8rem)]'
  return count > 5 ? 'text-[min(5cqw,2.25rem)]' : 'text-[10.5cqw] sm:text-[min(6.6cqw,3.5rem)]'
}

export default function TopCups({ cups, hrefFor }: { cups: Cup[]; hrefFor: (cup: Cup) => string }) {
  return (
    <>
      <p className={KICKER}>{cups.length === 1 ? 'The cup you liked best' : `${cups.length}-way tie at the top`}</p>
      <ul className={`font-serif leading-none tracking-tight ${sizeFor(cups.length)}`}>
        {cups.map(cup => (
          <li key={cup.day.day} className="border-t-4 border-gray-950 py-[0.3em]">
            <Link href={hrefFor(cup)} className="decoration-2 underline-offset-4 hover:underline">{cup.day.coffee}</Link>
            <p className="mt-2 font-sans text-sm tracking-normal sm:text-base"><RoasterName day={cup.day} /></p>
          </li>
        ))}
      </ul>
    </>
  )
}
