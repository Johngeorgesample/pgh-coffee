'use client'

import { useMemo } from 'react'
import { useAuth } from '@/app/components/AuthProvider'
import LidGrid from '@/app/components/advent/recap/LidGrid'
import Panels from '@/app/components/advent/recap/Panels'
import Prompt from '@/app/components/advent/recap/Prompt'
import Skyline from '@/app/components/advent/recap/Skyline'
import type { SavedCup } from '@/app/components/advent/TastingJournal'
import { joinLineup, recapOf } from '@/app/utils/adventRecap'
import type { AdventDay } from '@/data/advent'
import { useJsonResource } from '@/hooks/useJsonResource'

type Stop = { step: number; entry: AdventDay; href: string }

const useCups = () => {
  const { user, loading: authLoading } = useAuth()
  const { data, error, loading } = useJsonResource<SavedCup[]>(user ? '/api/journal' : null, { key: user?.id })
  const cups = useMemo(() => (Array.isArray(data) ? joinLineup(data) : []), [data])
  return { cups, signedIn: user !== null, failed: error !== null, loading: authLoading || loading }
}

const EmptyRecap = ({ stops, signedIn, failed }: { stops: Stop[]; signedIn: boolean; failed: boolean }) => (
  <section
    aria-labelledby="advent-recap"
    className="mt-10 flex min-h-[34rem] flex-col overflow-hidden rounded-2xl border-4 border-gray-950 bg-gray-950 text-white shadow-[6px_6px_0_#030712]"
  >
    <Skyline />
    <div className="p-6 sm:p-10">
      <h3 id="advent-recap" className="font-serif text-6xl leading-none tracking-tight text-yellow-300 sm:text-8xl">That&rsquo;s the box.</h3>
      <Prompt signedIn={signedIn} failed={failed} />
      {signedIn && !failed && <LidGrid stops={stops} />}
    </div>
  </section>
)

export default function AdventRecap({ stops }: { stops: Stop[] }) {
  const { cups, signedIn, failed, loading } = useCups()
  const recap = useMemo(() => recapOf(cups), [cups])
  if (loading) return null
  if (recap.top.length === 0) return <EmptyRecap stops={stops} signedIn={signedIn} failed={failed} />
  return <Panels cups={cups} recap={recap} hrefFor={cup => stops.find(stop => stop.entry.day === cup.day.day)!.href} />
}
