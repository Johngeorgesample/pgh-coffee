'use client'

import { useEffect, useState } from 'react'
import { parseYMDLocal } from '@/app/utils/utils'
import { NewsCard } from '@/app/components/NewsCard'
import { NewsItem } from '@/types/news-types'


const fetchUpdates = async () => {
  const response = await fetch('/api/updates')
  return await response.json()
}

export const News = () => {
  const [ updates, setUpdates ] = useState([])

  useEffect(() => {
    fetchUpdates().then(setUpdates)
  }, [])

  // ensure newest first
  const items = [...updates].sort((a: any, b: any) => parseYMDLocal(b.post_date).getTime() - parseYMDLocal(a.post_date).getTime())

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="mt-20 px-4 py-3 leading-relaxed">
        <ul className="divide-y divide-gray-200">
          {items.map((entry: NewsItem) => (
            <NewsCard key={entry.id ?? entry.title} item={entry} />
          ))}
        </ul>
      </div>
    </div>
  )
}
