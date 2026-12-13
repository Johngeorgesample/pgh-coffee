'use client'

import { useEffect, useState } from 'react'
import { parseYMDLocal } from '@/app/utils/utils'
import { NewsCard } from '@/app/components/NewsCard'
import { NewsItem } from '@/types/news-types'

const fetchUpdates = async (signal: AbortSignal) => {
  const response = await fetch('/api/updates', { signal })
  if (!response.ok) throw new Error(`Unable to load news (${response.status})`)
  return (await response.json()) as NewsItem[]
}

export const News = () => {
  const [updates, setUpdates] = useState<NewsItem[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchUpdates(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setUpdates(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])

  // Show newest first and put undated items last.
  const items = [...updates].sort((a, b) => {
    if (!a.post_date) return b.post_date ? 1 : 0
    if (!b.post_date) return -1
    return parseYMDLocal(b.post_date).getTime() - parseYMDLocal(a.post_date).getTime()
  })

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="mt-20 px-4 py-3 leading-relaxed">
        {failed && <p role="alert">Couldn’t load news. Try reopening the list.</p>}
        <ul className="divide-y divide-gray-200">
          {items.map((entry: NewsItem) => (
            <NewsCard key={entry.id ?? entry.title} item={entry} />
          ))}
        </ul>
      </div>
    </div>
  )
}
