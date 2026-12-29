import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AdventCTA } from '@/app/components/Explore/AdventCTA'

vi.mock('next/image', () => ({ default: () => null }))
vi.mock('@/hooks', () => ({ useAnalytics: () => vi.fn() }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('disappears from an open page when Christmas ends in Pittsburgh', () => {
  vi.setSystemTime(new Date('2026-12-25T23:59:30-05:00'))
  render(<AdventCTA />)
  expect(screen.getByRole('link')).toHaveTextContent('Day 25 is open')

  act(() => vi.advanceTimersByTime(60_000))
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})
