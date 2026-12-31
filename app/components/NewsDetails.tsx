'use client'

import { useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, ChevronRight, MapPin, Share2 } from 'lucide-react'
import { useShopSelection, useCopyToClipboard, useAnalytics } from '@/hooks'
import { formatDBShopAsFeature } from '@/app/utils/utils'
import { NewsItem } from '@/types/news-types'
import { TagBadge } from './TagBadge'
import CopyLinkToast from './CopyLinkToast'
import NearbyShops from './NearbyShops'
import { buildStaticMapUrl } from '@/app/utils/maps'

const parseDate = (dateStr: string) => new Date(dateStr + 'T00:00:00')

const formatNewsDate = (dateStr: string) =>
  parseDate(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0))

const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const formatRelativeDate = (dateStr: string) => {
  const days = Math.round((parseDate(dateStr).getTime() - startOfToday().getTime()) / 86_400_000)
  if (Math.abs(days) < 30) return RELATIVE_TIME_FORMATTER.format(days, 'day')
  if (Math.abs(days) < 365) return RELATIVE_TIME_FORMATTER.format(Math.round(days / 30), 'month')
  return RELATIVE_TIME_FORMATTER.format(Math.round(days / 365), 'year')
}

const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const shopMapUrl = (shop: NewsItem['shop']) =>
  shop?.longitude != null && shop?.latitude != null ? buildStaticMapUrl(shop.longitude, shop.latitude) : null

const newsHeroImage = (news: NewsItem) => news.image_url || news.shop?.photo || shopMapUrl(news.shop)

const NewsHero = ({ src }: { src: string }) => (
  <div className="relative h-[26rem] bg-cover bg-center" style={{ backgroundImage: `url('${src}')` }}>
    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-white" />
  </div>
)

const NewsMeta = ({ news, onShopClick }: { news: NewsItem; onShopClick: () => void }) => (
  <div className="mt-4 flex items-center gap-3 text-sm text-slate-500">
    {news.post_date && (
      <time dateTime={news.post_date} title={formatNewsDate(news.post_date)}>
        {formatRelativeDate(news.post_date)}
      </time>
    )}
    {news.post_date && news.shop && <span className="h-1 w-1 rounded-full bg-slate-300" />}
    {news.shop && (
      <button onClick={onShopClick} className="flex items-center gap-1 font-semibold text-amber-700 hover:underline">
        <MapPin className="h-3.5 w-3.5" />
        {news.shop.neighborhood || news.shop.name}
      </button>
    )}
  </div>
)

const CreditLabel = ({ children }: { children: React.ReactNode }) => (
  <span className="text-xs font-bold uppercase tracking-widest text-slate-500">{children}</span>
)

const NewsCredits = ({
  news,
  onRoasterClick,
  onExternalLink,
}: {
  news: NewsItem
  onRoasterClick: () => void
  onExternalLink: () => void
}) => {
  if (!news.roaster && !news.url) return null
  return (
    <ul className="mt-8 divide-y divide-slate-200 border-y border-slate-200 text-[15px]">
      {news.roaster && (
        <li>
          <button onClick={onRoasterClick} className="flex w-full items-center justify-between py-3 text-left">
            <CreditLabel>Roaster</CreditLabel>
            <span className="flex items-center gap-1 font-semibold">
              {news.roaster.name}
              <ChevronRight className="h-4 w-4 opacity-50" />
            </span>
          </button>
        </li>
      )}
      {news.url && (
        <li>
          <a
            href={news.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onExternalLink}
            className="flex items-center justify-between py-3 no-underline"
          >
            <CreditLabel>Source</CreditLabel>
            <span className="flex items-center gap-1 font-semibold">
              {hostname(news.url)}
              <ArrowUpRight className="h-4 w-4 opacity-50" />
            </span>
          </a>
        </li>
      )}
    </ul>
  )
}

export const NewsDetails = ({ news }: { news: NewsItem }) => {
  const { showToast, copyCurrentUrl, closeToast } = useCopyToClipboard()
  const plausible = useAnalytics()
  const router = useRouter()
  const { handleShopSelect } = useShopSelection()
  const hero = newsHeroImage(news)
  const shop = useMemo(() => (news.shop ? formatDBShopAsFeature(news.shop) : null), [news.shop])

  useEffect(() => {
    plausible('NewsView', {
      props: { newsId: news.id, newsTitle: news.title },
    })
  }, [news.id, news.title, plausible])

  const handleShopClick = () => {
    if (shop) handleShopSelect(shop)
  }

  const handleRoasterClick = () => {
    if (!news.roaster) return
    plausible('NewsDetailsRoasterClick', {
      props: { newsId: news.id, newsTitle: news.title, roasterSlug: news.roaster.slug },
    })
    router.push(`/roasters/${encodeURIComponent(news.roaster.slug)}`)
  }

  const handleExternalLink = () => {
    if (!news.url) return
    plausible('NewsExternalLinkClick', {
      props: { newsId: news.id, newsTitle: news.title, url: news.url },
    })
  }

  return (
    <div className="flex h-full flex-col bg-white text-slate-900">
      <div className="flex-grow overflow-y-auto pb-6">
        {hero && <NewsHero src={hero} />}
        <div className={`relative px-6 ${hero ? '-mt-24' : 'pt-28 lg:pt-24'}`}>
          <div className="flex flex-wrap gap-2">
            {(news.tags?.length ? news.tags : [undefined]).map(tag => (
              <TagBadge key={tag ?? 'news'} tag={tag} />
            ))}
          </div>
          <h1 className="mt-3 font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">{news.title}</h1>
          <NewsMeta news={news} onShopClick={handleShopClick} />
          {news.description && (
            <p className="mt-6 text-[17px] leading-relaxed text-slate-700">
              {news.description}
            </p>
          )}
          <NewsCredits news={news} onRoasterClick={handleRoasterClick} onExternalLink={handleExternalLink} />
          <p className="mt-6 text-[11px] italic text-gray-400">Information may have changed since this was posted.</p>
        </div>
        {shop && (
          <div className="mt-6 px-2 sm:px-0">
            <NearbyShops shop={shop} />
          </div>
        )}
      </div>

      <div className="flex shrink-0 gap-2 border-t border-gray-100 p-6">
        {news.shop && !news.shop.permanently_closed && (
          <button
            onClick={handleShopClick}
            className="flex-1 rounded-full bg-yellow-300 py-4 font-bold text-slate-900 shadow-sm transition-[background-color,box-shadow,transform,scale] hover:bg-yellow-200 hover:shadow-md active:scale-[0.98]"
          >
            Visit {news.shop.name}
          </button>
        )}
        <button
          onClick={copyCurrentUrl}
          aria-label="Share"
          className="rounded-full border border-stone-200 bg-white px-5 py-4 text-slate-900 shadow-sm transition-[background-color,box-shadow,transform,scale] hover:bg-stone-50 hover:shadow-md active:scale-[0.98]"
        >
          <Share2 className="h-5 w-5" />
        </button>
      </div>

      <CopyLinkToast isOpen={showToast} onClose={closeToast} />
    </div>
  )
}
