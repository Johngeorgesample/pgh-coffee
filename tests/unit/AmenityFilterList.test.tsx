import { beforeEach, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { AmenityFilterList } from '@/app/components/AmenityFilterList'
import useShopsStore from '@/stores/coffeeShopsStore'

vi.mock('@/hooks', () => ({ useAnalytics: () => vi.fn() }))

beforeEach(() => useShopsStore.setState({ activeAmenityFilters: ['restroom'] }))

test('the collapsed list still shows an active filter from behind More', () => {
  render(<AmenityFilterList />)
  expect(screen.getByRole('button', { name: 'Restroom' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Tight seating' })).toBeNull()
})

test('while searching, only active filters show and can be removed', () => {
  render(<AmenityFilterList activeOnly />)
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Restroom'])

  fireEvent.click(screen.getByRole('button', { name: 'Restroom' }))
  expect(useShopsStore.getState().activeAmenityFilters).toEqual([])
})
