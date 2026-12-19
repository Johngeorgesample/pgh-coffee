'use client'

import { useJsonResource } from '@/hooks/useJsonResource'
import { parseYMDLocal } from '@/app/utils/utils'
import { NewsCard } from '@/app/components/NewsCard'
import { NewsItem } from '@/types/news-types'

export const News = () => {
  const { data, error } = useJsonResource<NewsItem[]>('/api/updates')
  const updates = Array.isArray(data) ? data : []
  const failed = error !== null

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
