import Link from 'next/link'
import LockedLid from '@/app/components/advent/sealed-jars/LockedLid'
import { PRESS } from '@/app/components/advent/ui'
import type { AdventDay } from '@/data/advent'

type Stop = { step: number; entry: AdventDay; href: string }

export default function LidGrid({ stops }: { stops: Stop[] }) {
  return (
    <ul className="mt-8 grid grid-cols-5 gap-3 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
      {stops.map(({ step, entry, href }) => (
        <li key={entry.day}>
          <Link href={href} aria-label={`Day ${step}`} className={`block ${PRESS}`}>
            <LockedLid jar={entry.day} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
