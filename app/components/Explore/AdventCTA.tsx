'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useAnalytics } from '@/hooks'
import { ADVENT_CTA_IMAGE_QUALITY, ADVENT_CTA_IMAGE_SIZES, adventTeaser, currentDate } from '@/app/utils/advent'
import top from '@/public/advent/top.webp'

export const AdventCTA = () => {
  const plausible = useAnalytics()
  const [teaser, setTeaser] = useState<string | null>(() => adventTeaser(new Date()))
  useEffect(() => {
    const refresh = () => setTeaser(adventTeaser(currentDate()))
    refresh()
    const id = setInterval(refresh, 60_000)
    return () => clearInterval(id)
  }, [])

  if (!teaser) return null

  return (
    <Link
      href="/advent"
      prefetch={false}
      onClick={() => plausible('AdventCTAClick', { props: { teaser } })}
      className="my-5 mr-2 block -rotate-1 overflow-hidden rounded-3xl border-4 border-gray-950 bg-yellow-300 shadow-[6px_6px_0_#030712] transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:rotate-0 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[3px_3px_0_#030712] motion-reduce:transition-none"
    >
      <Image
        src={top}
        alt=""
        priority
        quality={ADVENT_CTA_IMAGE_QUALITY}
        sizes={ADVENT_CTA_IMAGE_SIZES}
        className="h-32 w-full border-b-4 border-gray-950 object-cover"
      />
      <div className="px-7 py-7">
        <p className="text-xs font-semibold tracking-[0.2em] text-gray-900 uppercase">Advent calendar · 2026</p>
        <p className="mt-3 font-serif text-3xl leading-tight tracking-tight text-gray-950 text-balance">
          <span className="whitespace-nowrap">Twenty-five</span> days of Pittsburgh coffee.
        </p>
        <span
          suppressHydrationWarning
          className="mt-6 inline-flex items-center rounded-2xl bg-gray-950 px-5 py-3 text-sm font-semibold text-yellow-300"
        >
          {teaser} →
        </span>
      </div>
    </Link>
  )
}
