import Link from 'next/link'
import { Check } from 'lucide-react'
import LockedLid from '@/app/components/advent/sealed-jars/LockedLid'
import { PRESS } from '@/app/components/advent/ui'
import type { AdventDay } from '@/data/advent'

type Stop = { step: number; entry: AdventDay; href: string }

const LoggedMark = ({ delay }: { delay: number }) => (
  <span
    data-reveal
    style={{ animationDelay: `${delay}ms` }}
    className="absolute -right-1 -bottom-1 flex size-6 animate-stamp items-center justify-center rounded-full border-2 border-gray-950 bg-white motion-reduce:animate-none"
  >
    <Check aria-hidden className="size-3.5" strokeWidth={4} />
  </span>
)

export default function LidGrid({ stops, logged }: { stops: Stop[]; logged: Set<number> }) {
  return (
    <ul className="mx-auto mt-8 grid max-w-md grid-cols-5 gap-3">
      {stops.map(({ step, entry, href }) => {
        const isLogged = logged.has(entry.day)
        return (
          <li key={entry.day}>
            <Link href={href} aria-label={`Day ${step}, ${isLogged ? 'logged' : 'not logged yet'}`} className={`relative block ${PRESS}`}>
              <LockedLid jar={entry.day} className={isLogged || logged.size === 0 ? '' : 'opacity-50'} />
              {isLogged && <LoggedMark delay={step * 60} />}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
