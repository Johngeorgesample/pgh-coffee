import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { TShop } from '@/types/shop-types'
import { AmenitiesSection, OwnerEditState } from '@/app/components/owner/OwnerEditing'

vi.mock('@/hooks/useAnalytics', () => ({ useAnalytics: () => vi.fn() }))
vi.mock('@/stores/coffeeShopsStore', () => ({ default: { getState: () => ({ replaceShop: vi.fn() }) } }))

const edit: OwnerEditState = { openSection: 'amenities', requestOpen: vi.fn(), setDirty: vi.fn(), onSaved: vi.fn() }

test('saving amenities drops stored keys the form cannot show, instead of failing validation', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
  vi.stubGlobal('fetch', fetchMock)
  const shop = { properties: { uuid: 'a', amenities: ['free_wifi', 'drive_thru'] } } as unknown as TShop
  render(<AmenitiesSection shop={shop} edit={edit} />)
  fireEvent.click(screen.getByRole('button', { name: 'Pastries' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ amenities: ['free_wifi', 'pastries'] })
})
