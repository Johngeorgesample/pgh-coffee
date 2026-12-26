import Link from 'next/link'
import LockedLid from '@/app/components/advent/sealed-jars/LockedLid'
import { PRESS } from '@/app/components/advent/ui'
import type { AdventDay } from '@/data/advent'

type Stop = { step: number; entry: AdventDay; href: string }

export default function LidGrid({ stops }: { stops: Stop[] }) {
  return (
    <ul className="mx-auto mt-8 grid max-w-md grid-cols-5 gap-3">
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
