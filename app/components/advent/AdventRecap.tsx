'use client'

import { useMemo } from 'react'
import { useAuth } from '@/app/components/AuthProvider'
import LidGrid from '@/app/components/advent/recap/LidGrid'
import NextStops from '@/app/components/advent/recap/NextStops'
import Prompt from '@/app/components/advent/recap/Prompt'
import Stats from '@/app/components/advent/recap/Stats'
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

export default function AdventRecap({ stops }: { stops: Stop[] }) {
  const { cups, signedIn, failed, loading } = useCups()
  const recap = useMemo(() => recapOf(cups), [cups])
  if (loading) return null

  return (
    <section
      data-reveal
      aria-labelledby="advent-recap"
      className="mt-10 animate-rise rounded-2xl border-4 border-gray-950 bg-yellow-300 p-5 text-gray-950 shadow-[6px_6px_0_#030712] motion-reduce:animate-none sm:p-8"
    >
      <p className="text-xs font-bold uppercase tracking-[0.2em]">Twenty-five jars later</p>
      <h3 id="advent-recap" className="mt-1 font-serif text-4xl tracking-tight md:text-5xl">That&rsquo;s the box.</h3>
      {recap.top ? <Stats recap={recap} count={cups.length} /> : <Prompt signedIn={signedIn} failed={failed} />}
      <LidGrid stops={stops} logged={new Set(cups.map(cup => cup.day.day))} />
      {recap.next.length > 0 && <NextStops cups={recap.next} />}
    </section>
  )
}
