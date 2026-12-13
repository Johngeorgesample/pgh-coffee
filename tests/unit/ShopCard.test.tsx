import { describe, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ShopCard from '@/app/components/ShopCard'
import { roundDistance, generateDistanceText } from '@/app/utils/distance'
import type { TShop } from '@/types/shop-types'

const handleShopSelectMock = vi.fn()
const setHoveredShopMock = vi.fn()
const prefetchMock = vi.fn()

vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: prefetchMock }) }))

vi.mock('@/hooks', () => ({
  useShopSelection: () => ({ handleShopSelect: handleShopSelectMock }),
  useAnalytics: () => vi.fn(),
}))

vi.mock('@/stores/coffeeShopsStore', () => ({
  __esModule: true,
  default: (selector: (s: unknown) => unknown) => selector({ setHoveredShop: setHoveredShopMock }),
}))

describe('roundDistance', () => {
  it('rounds to 2 decimal places for Miles', () => {
    expect(roundDistance({ units: 'Miles', distance: 1.23456 })).toBe(1.23)
    expect(roundDistance({ units: 'Miles', distance: 5.678 })).toBe(5.68)
  })

  it('rounds to whole numbers for Meters', () => {
    expect(roundDistance({ units: 'Meters', distance: 1234.56 })).toBe(1235)
    expect(roundDistance({ units: 'Meters', distance: 567.89 })).toBe(568)
  })
})

describe('generateDistanceText', () => {
  it('formats distance with Miles correctly', () => {
    expect(generateDistanceText({ units: 'Miles', distance: '1.23456' })).toBe('1.23 miles away')
  })

  it('formats distance with Meters correctly', () => {
    expect(generateDistanceText({ units: 'Meters', distance: '1234.56' })).toBe('1235 meters away')
  })
})

describe('ShopCard', () => {
  const mockShop: TShop = {
    type: 'shop',
    properties: {
      company: null,
      name: 'Test Shop',
      neighborhood: 'Downtown',
      address: '456 Murray Ave, Pittsburgh, PA 15217',
      photo: 'test-photo-url.jpg',
      website: 'https://testshop.com',
      uuid: '1234'
    },
    geometry: {
      type: 'Point',
      coordinates: [-79.925, 40.4363],
    },
  }

  const defaultProps = {
    shop: mockShop,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('prefetches the shop page on hover so the click has nothing left to load', () => {
    render(<ShopCard {...defaultProps} />)

    fireEvent.mouseEnter(screen.getByRole('button'))

    expect(prefetchMock).toHaveBeenCalledWith('/shops/test-shop-downtown-1234')
  })

  it('renders shop name and neighborhood', () => {
    render(<ShopCard {...defaultProps} />)

    expect(screen.getByText('Test Shop')).toBeTruthy()
    expect(screen.getByText('Downtown')).toBeTruthy()
  })

  it('renders distance when distance and units are provided', () => {
    render(<ShopCard {...defaultProps} distance="1.23456" units="Miles" />)

    expect(screen.getByText('1.23 miles away')).toBeTruthy()
  })

  it('does not render distance when distance or units are missing', () => {
    const { rerender } = render(<ShopCard {...defaultProps} />)
    expect(screen.queryByText(/away/)).toBeNull()

    rerender(<ShopCard {...defaultProps} distance="1.23" />)
    expect(screen.queryByText(/away/)).toBeNull()

    rerender(<ShopCard {...defaultProps} units="Miles" />)
    expect(screen.queryByText(/away/)).toBeNull()
  })

  it('sets background image with alt text when photo is provided', () => {
    render(<ShopCard {...defaultProps} />)
    const img = screen.getByRole('img')
    expect(img).toBeTruthy()
    expect(img).toHaveAttribute('alt', 'Test Shop')
  })

  it('does not set background image when photo is missing', () => {
    const shopWithoutPhoto = {
      ...mockShop,
      properties: { ...mockShop.properties, photo: undefined },
    }
    render(<ShopCard {...defaultProps} shop={shopWithoutPhoto} />)
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('calls handleShopSelect when clicked', () => {
    render(<ShopCard {...defaultProps} />)
    fireEvent.click(screen.getByRole('button'))
    expect(handleShopSelectMock).toHaveBeenCalledWith(mockShop)
  })

  it('shows verified badge for a verified shop', () => {
    const shop = { ...mockShop, properties: { ...mockShop.properties, verified: true } }
    render(<ShopCard {...defaultProps} shop={shop} />)
    expect(screen.getByText('Verified')).toBeTruthy()
  })

  it('shows no verified badge for an unverified shop', () => {
    render(<ShopCard {...defaultProps} />)
    expect(screen.queryByText('Verified')).toBeNull()
  })

  it('renders a native button inside a list item for valid accessibility', () => {
    render(<ShopCard {...defaultProps} />)
    const button = screen.getByRole('button')
    expect(button.tagName).toBe('BUTTON')
    expect(button.getAttribute('type')).toBe('button')
    expect(button.parentElement?.tagName).toBe('LI')
    expect(button.parentElement?.getAttribute('role')).toBeNull()
  })
})
