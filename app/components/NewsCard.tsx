'use client'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { formatDBShopAsFeature, parseYMDLocal } from '../utils/utils'
import { isOptimizableImageUrl } from '@/app/utils/imageUrl'
import { useShopSelection, useAnalytics } from '@/hooks'
import usePanelStore from '@/stores/panelStore'
import { buildContentSlug } from '@/app/utils/slug'
import { NewsDetails } from './NewsDetails'
import { NewsItem } from '@/types/news-types'
import { TagBadge } from './TagBadge'
import { DbShop } from '@/types/shop-types'

type NewsCardProps = {
  item: NewsItem
  showShop?: boolean
}

const MONTH_DAY_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const MONTH_DAY_YEAR_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const postedOn = (ymd?: string | null) => {
  if (!ymd) return null
  const date = parseYMDLocal(ymd)
  const formatter = date.getFullYear() === new Date().getFullYear() ? MONTH_DAY_FORMATTER : MONTH_DAY_YEAR_FORMATTER
  return formatter.format(date)
}

const useOpenNews = (item: NewsItem) => {
  const setPanelContent = usePanelStore(s => s.setPanelContent)
  const router = useRouter()
  const plausible = useAnalytics()

  return () => {
    if (!item.id) return
    plausible('NewsCardClick', { props: { newsId: item.id, newsTitle: item.title } })
    router.push(`/news/${buildContentSlug({ id: item.id, title: item.title })}`)
    setPanelContent(<NewsDetails news={item} />, 'news')
  }
}

const TagLine = ({ item }: { item: NewsItem }) => {
  const tag = item.tags?.[0]
  const date = postedOn(item.post_date)
  return (
    <p className="flex items-center gap-2">
      <TagBadge tag={tag} size="sm" />
      {date && <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{date}</span>}
    </p>
  )
}

const ShopRow = ({ shop }: { shop: DbShop }) => {
  const { handleShopSelect } = useShopSelection()
  return (
    <button
      type="button"
      onClick={() => handleShopSelect(formatDBShopAsFeature(shop))}
      className="mt-3 flex w-full items-center gap-3 rounded-lg border border-gray-200 p-2 text-left transition-colors hover:bg-gray-50"
    >
      <span className="size-9 shrink-0 overflow-hidden rounded-full bg-yellow-300">
        {shop.photo &&
          (isOptimizableImageUrl(shop.photo) ? (
            <Image src={shop.photo} alt="" width={36} height={36} sizes="36px" className="size-full object-cover" />
          ) : (
            <img src={shop.photo} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
          ))}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-sm font-semibold text-gray-900">{shop.name}</span>
        <span className="block truncate text-xs text-gray-500">{shop.neighborhood}</span>
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-gray-400" />
    </button>
  )
}

export const NewsCard = ({ item, showShop = true }: NewsCardProps) => {
  const openNews = useOpenNews(item)

  return (
    <li className="py-5">
      <TagLine item={item} />
      <h3 className="mt-0.5 text-base font-semibold leading-snug text-gray-900">
        <button type="button" onClick={openNews} className="cursor-pointer text-left hover:underline">
          {item.title}
        </button>
      </h3>
      {item.description && (
        <p className="mt-2 text-sm leading-relaxed text-gray-600 line-clamp-3">{item.description}</p>
      )}
      {showShop && item.shop && <ShopRow shop={item.shop} />}
    </li>
  )
}
