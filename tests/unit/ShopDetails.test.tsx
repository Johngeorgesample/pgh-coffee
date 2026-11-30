import { render, screen, fireEvent } from '@testing-library/react'
import type { TShop } from '@/types/shop-types'
import ShopDetails from '@/app/components/ShopDetails'

vi.mock('@/hooks/useIsOwner', () => ({ useIsOwner: () => true }))
vi.mock('@/app/components/PanelHeader', () => ({ default: () => null }))
vi.mock('@/app/components/PanelContent', () => ({ default: () => null }))
vi.mock('@/stores/coffeeShopsStore', () => ({
  default: (select: (s: unknown) => unknown) => select({ currentShop: { properties: {} } }),
}))

const shop = (uuid: string) => ({ properties: { uuid } }) as unknown as TShop

test('moving to another shop closes the editor opened on the previous one', () => {
  const { rerender } = render(<ShopDetails shop={shop('a')} />)
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  rerender(<ShopDetails shop={shop('b')} />)
  expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute('aria-pressed', 'false')
})
