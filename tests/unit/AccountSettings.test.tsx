import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Settings from '@/app/account/components/Settings'

vi.mock('@/hooks', () => ({
  useOwnProfile: () => ({
    profile: { user_id: 'user-1', is_public: false },
    setProfile: vi.fn(),
    loading: false,
    error: null,
  }),
}))

vi.mock('@/app/account/AccountDetails', () => ({ default: () => null }))

describe('Account settings', () => {
  it('names the public profile switch', () => {
    render(<Settings />)

    expect(screen.getByRole('switch', { name: 'Public profile' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })
})
