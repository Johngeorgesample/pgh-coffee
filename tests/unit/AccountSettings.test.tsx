import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import Settings from '@/app/account/components/Settings'

const { useOwnProfile } = vi.hoisted(() => ({ useOwnProfile: vi.fn() }))

vi.mock('@/hooks', async () => ({
  useOwnProfile,
  useCopyToClipboard: (await import('@/hooks/useCopyToClipboard')).useCopyToClipboard,
}))

const mockProfile = (isPublic: boolean) => {
  useOwnProfile.mockReturnValue({
    profile: { user_id: 'user-1', is_public: isPublic },
    setProfile: vi.fn(),
    loading: false,
    error: null,
  })
}

vi.mock('@/app/account/AccountDetails', () => ({ default: () => null }))

describe('Account settings', () => {
  it('names the public profile switch', () => {
    mockProfile(false)
    render(<Settings />)

    expect(screen.getByRole('switch', { name: 'Public profile' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })

  it('hydrates a public profile and then shows a share link using the browser origin', async () => {
    mockProfile(true)
    const container = document.body.appendChild(document.createElement('div'))

    vi.stubGlobal('window', undefined)
    try {
      container.innerHTML = renderToString(<Settings />)
    } finally {
      vi.unstubAllGlobals()
    }
    expect(within(container).queryByRole('link', { name: 'View' })).not.toBeInTheDocument()

    const onRecoverableError = vi.fn()
    render(<Settings />, { container, hydrate: true, onRecoverableError })

    expect(await within(container).findByRole('link', { name: 'View' })).toHaveAttribute(
      'href',
      `${window.location.origin}/u/user-1`,
    )
    expect(onRecoverableError).not.toHaveBeenCalled()
  })
})
