import { ReactNode } from 'react'
import TrackedLink from '@/app/components/advent/TrackedLink'
import LockedLid from '@/app/components/advent/sealed-jars/LockedLid'
import type { Cup, recapOf } from '@/app/utils/adventRecap'

type Recap = ReturnType<typeof recapOf>

const LABEL = 'text-[10px] font-bold uppercase tracking-[0.2em]'

const Stat = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="rounded-lg border-2 border-gray-950 bg-white p-3">
    <dt className={LABEL}>{label}</dt>
    <dd className="mt-1 font-serif text-xl leading-tight">{children}</dd>
  </div>
)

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

const TopCup = ({ cup, tied }: { cup: Cup; tied: number }) => (
  <div className="mt-6 flex items-center gap-4 rounded-lg border-2 border-gray-950 bg-white p-4">
    <LockedLid jar={cup.day.day} className="w-20! shrink-0" />
    <div>
      <p className={LABEL}>Your top cup</p>
      <p className="mt-1 font-serif text-2xl leading-tight text-balance">{cup.day.coffee}</p>
      <p className="mt-1 text-sm">
        <RoasterName day={cup.day} /> · {cup.entry.rating} out of 5
        {tied > 0 && `, tied with ${tied} ${tied === 1 ? 'other' : 'others'}`}
      </p>
    </div>
  </div>
)

export default function Stats({ recap, count }: { recap: Recap; count: number }) {
  const { top, tiedWithTop, newRoasters, palate, method } = recap
  return (
    <>
      <TopCup cup={top} tied={tiedWithTop} />
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <Stat label="Cups logged">{count} of 25</Stat>
        {newRoasters > 0 && <Stat label="Roasters you met">{newRoasters} new to you</Stat>}
        {palate.length > 0 && <Stat label="You kept tasting">{palate.join(', ')}</Stat>}
        {method && <Stat label="Usual brew">{method}</Stat>}
      </dl>
    </>
  )
}
