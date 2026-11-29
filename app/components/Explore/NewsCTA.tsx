'use client'

import { useEffect, useState } from 'react'
import { useAnalytics } from '@/hooks'
import { ChevronRight } from 'lucide-react';
import usePanelStore from '@/stores/panelStore'
import useExploreStore from '@/stores/exploreStore'
import { News } from '@/app/components/News'
import { NewsCard } from '@/app/components/NewsCard'

const NewsCardSkeleton = () => (
  <li className="py-5 animate-pulse">
    <div className="h-3 w-24 bg-stone-200 rounded" />
    <div className="mt-2 h-5 w-3/4 bg-stone-200 rounded" />
    <div className="mt-3 h-4 w-full bg-stone-100 rounded" />
    <div className="mt-1 h-4 w-2/3 bg-stone-100 rounded" />
  </li>
)

export const NewsCTA = () => {
  const plausible = useAnalytics()
  const setPanelContent = usePanelStore(s => s.setPanelContent)
  const news = useExploreStore(s => s.news)
  const newsError = useExploreStore(s => s.newsError)
  const newsLoading = useExploreStore(s => s.newsLoading)
  const fetchNews = useExploreStore(s => s.fetchNews)
  const [fadeIn] = useState(newsLoading)

  useEffect(() => {
    fetchNews()
  }, [fetchNews])

  if (newsError) return null

  const openNews = () => {
    plausible('ViewAllClick', { props: { section: 'news' } })
    setPanelContent(<News />, 'news')

    const url = new URL(window.location.href)
    url.searchParams.delete('shop')
    url.searchParams.delete('company')
    url.searchParams.delete('roaster')
    url.searchParams.delete('event')
    url.searchParams.delete('events')
    const baseUrl = url.origin + url.pathname
    window.history.replaceState({}, '', baseUrl + '?news')
  }

  const lastTwo = news?.slice(0, 2) ?? []

  if (!newsLoading && lastTwo.length === 0) return null

  return (
    <>
      <div className="flex items-center justify-between">
        <h3 className="flex-1 text-xs font-semibold uppercase tracking-wider text-stone-500">
          Latest news
        </h3>
        <button
          type="button"
          className="flex gap-0.5 items-center text-sm font-medium transition-colors hover:opacity-80"
          style={{ color: 'lab(45 10 50)' }}
          onClick={openNews}
        >
          View all
          <ChevronRight className="size-5"/>
        </button>
      </div>

      <ul className={`divide-y divide-gray-200 ${fadeIn && !newsLoading ? 'animate-amenity-chip-fade' : ''}`}>
        {newsLoading ? (
          <>
            <NewsCardSkeleton />
            <NewsCardSkeleton />
          </>
        ) : (
          lastTwo.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))
        )}
      </ul>
    </>
  )
}
