import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { NewsDetails } from '@/app/components/NewsDetails'
import type { NewsItem } from '@/types/news-types'

const pushMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/hooks', () => ({
  useShopSelection: () => ({ handleShopSelect: vi.fn() }),
  useCopyToClipboard: () => ({ showToast: false, copyCurrentUrl: vi.fn(), closeToast: vi.fn() }),
  useAnalytics: () => vi.fn(),
}))

const newsWithRoaster = {
  id: 'news-1',
  title: 'Commonplace adds a new single origin',
  roaster: { name: 'Commonplace Coffee', slug: 'commonplace-coffee' },
} as NewsItem

describe('NewsDetails roaster link', () => {
  beforeEach(() => {
    pushMock.mockClear()
  })

  test('clicking the roaster navigates to its /roasters/{slug} page', () => {
    render(<NewsDetails news={newsWithRoaster} />)

    // The full news object (with its roaster) is now passed in directly, no fetch to await.
    const roasterButton = screen.getByRole('button', { name: /Commonplace Coffee/ })
    fireEvent.click(roasterButton)

    // The /roasters/{slug} route is what useRoasterRouteSync listens for; the
    // old ?roaster= query param this replaced went unhandled.
    expect(pushMock).toHaveBeenCalledWith('/roasters/commonplace-coffee')
  })
})

describe('NewsDetails hero', () => {
  test('falls back to the shop map when there is no article or shop photo', () => {
    const news = {
      title: 'Latte Lane opens a drive-thru',
      shop_id: 'shop-1',
      shop: { name: 'Latte Lane', neighborhood: 'New Kensington', photo: null, longitude: -79.75, latitude: 40.57 },
    } as unknown as NewsItem
    const { container } = render(<NewsDetails news={news} />)

    expect(container.querySelector('[style*="background-image"]')).toHaveStyle({ backgroundImage: "url('/api/shops/static-map/-79.75/40.57')" })
  })

  test('treats an empty image_url as missing and uses the shop photo', () => {
    const news = { title: 'Latte Lane opens', image_url: '', shop: { name: 'Latte Lane', photo: '/latte.jpg' } } as unknown as NewsItem
    const { container } = render(<NewsDetails news={news} />)

    expect(container.querySelector('[style*="background-image"]')).toHaveStyle({ backgroundImage: "url('/latte.jpg')" })
  })

  test('renders no hero when there is nothing to show', () => {
    const { container } = render(<NewsDetails news={{ title: 'The Roaming Bean opens' } as NewsItem} />)

    expect(container.querySelector('[style*="background-image"]')).toBeNull()
  })
})

describe('NewsDetails relative date', () => {
  test('a post dated today reads "today" in the afternoon', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 29, 13))
    render(<NewsDetails news={{ title: 'Afternoon post', post_date: '2026-11-29' } as NewsItem} />)
    vi.useRealTimers()

    expect(screen.getByText('today')).toBeInTheDocument()
  })
})
