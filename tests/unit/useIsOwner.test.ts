import { describe, test, expect, vi } from 'vitest'
import type { TShop } from '@/types/shop-types'

vi.mock('@/app/components/AuthProvider', () => ({ useAuth: () => ({ user: null }) }))

const { ownsShop } = await import('@/hooks/useIsOwner')

const shop = (uuid: string, companyId?: string) =>
  ({ properties: { uuid, company: companyId ? { id: companyId } : null } }) as unknown as TShop

describe('ownsShop', () => {
  test('a company grant covers every shop under that company', () => {
    expect(ownsShop(shop('a', 'co-1'), { companyIds: ['co-1'], shopIds: [] })).toBe(true)
  })

  test('a shop grant covers only that shop', () => {
    const grants = { companyIds: [], shopIds: ['a'] }
    expect(ownsShop(shop('a'), grants)).toBe(true)
    expect(ownsShop(shop('b'), grants)).toBe(false)
  })
})
