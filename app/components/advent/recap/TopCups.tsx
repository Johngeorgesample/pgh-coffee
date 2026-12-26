import Image from 'next/image'
import Link from 'next/link'
import TrackedLink from '@/app/components/advent/TrackedLink'
import LockedLid from '@/app/components/advent/sealed-jars/LockedLid'
import type { Cup } from '@/app/utils/adventRecap'
import { TITLE } from './styles'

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

const CoffeeLink = ({ cup, href }: { cup: Cup; href: string }) => (
  <Link href={href} className="decoration-2 underline-offset-4 hover:underline">{cup.day.coffee}</Link>
)

const SoleCup = ({ cup, href }: { cup: Cup; href: string }) => (
  <>
    <p className={TITLE}>The cup you liked best</p>
    <Image
      src={`/advent/labels/${cup.day.day}.webp`}
      alt=""
      width={480}
      height={480}
      sizes="240px"
      className="mt-6 size-44 rounded-full border-4 border-gray-950 shadow-[6px_6px_0_#030712] sm:size-60"
    />
    <p className="mt-8 font-serif text-2xl leading-tight text-balance sm:text-3xl"><CoffeeLink cup={cup} href={href} /></p>
    <p className="mt-1 text-lg"><RoasterName day={cup.day} /></p>
  </>
)

const TiedCup = ({ cup, href }: { cup: Cup; href: string }) => (
  <li className="flex items-center gap-4">
    <LockedLid jar={cup.day.day} className="w-14! shrink-0 sm:w-20!" />
    <div className="min-w-0">
      <p className="font-serif text-xl leading-tight text-balance sm:text-2xl"><CoffeeLink cup={cup} href={href} /></p>
      <p className="mt-1 text-sm"><RoasterName day={cup.day} /></p>
    </div>
  </li>
)

export default function TopCups({ cups, hrefFor }: { cups: Cup[]; hrefFor: (cup: Cup) => string }) {
  if (cups.length === 1) return <SoleCup cup={cups[0]} href={hrefFor(cups[0])} />
  return (
    <>
      <p className={TITLE}>{cups.length}-way tie at the top</p>
      <ul className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2 sm:gap-y-6">
        {cups.map(cup => <TiedCup key={cup.day.day} cup={cup} href={hrefFor(cup)} />)}
      </ul>
    </>
  )
}
