import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { AuthProvider, useAuth } from '@/app/components/AuthProvider'
import { hasSupabaseAuthCookie } from '@/lib/supabase/authCookie'
import { notifyBrowserClientCreated } from '@/lib/supabase/authBridge'

const createClientMock = vi.fn()

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => createClientMock(),
}))

function AuthStatus() {
  const { user, loading } = useAuth()
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
    </div>
  )
}

function makeMockClient(user: User | null = null) {
  let stateCallback: ((event: string, session: { user: User } | null) => void) | null = null
  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
      onAuthStateChange: vi.fn((cb: (event: string, session: { user: User } | null) => void) => {
        stateCallback = cb
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      }),
      signOut: vi.fn().mockResolvedValue({}),
    },
  } as unknown as SupabaseClient

  return {
    client,
    emitSignIn: (signedInUser: User) => stateCallback?.('SIGNED_IN', { user: signedInUser }),
  }
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.cookie = 'sb-testproj-auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
  })

  it('detects Supabase auth cookies', () => {
    expect(hasSupabaseAuthCookie('')).toBe(false)
    expect(hasSupabaseAuthCookie('theme=dark')).toBe(false)
    expect(hasSupabaseAuthCookie('theme=dark; sb-uljutxo-auth-token.0=abc')).toBe(true)
  })

  it('skips loading Supabase client when no auth cookie is present', async () => {
    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    expect(screen.getByTestId('email')).toHaveTextContent('none')
    expect(createClientMock).not.toHaveBeenCalled()
  })

  it('loads Supabase client when an auth cookie is present', async () => {
    document.cookie = 'sb-testproj-auth-token=session-value; path=/'
    const { client } = makeMockClient({ id: 'u1', email: 'coffee@pgh.coffee' } as User)
    createClientMock.mockReturnValue(client)

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('coffee@pgh.coffee'))
    expect(createClientMock).toHaveBeenCalledTimes(1)
  })

  it('loads Supabase client on focus after another tab signs in', async () => {
    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))

    const { client } = makeMockClient({ id: 'u3', email: 'other-tab@pgh.coffee' } as User)
    createClientMock.mockReturnValue(client)
    document.cookie = 'sb-testproj-auth-token=session-value; path=/'
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('other-tab@pgh.coffee'))
  })

  it('subscribes to auth changes when a client is created later on an anonymous session', async () => {
    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))

    const { client, emitSignIn } = makeMockClient(null)
    act(() => {
      notifyBrowserClientCreated(client)
    })

    await waitFor(() => expect(client.auth.onAuthStateChange).toHaveBeenCalled())

    act(() => {
      emitSignIn({ id: 'u2', email: 'new@pgh.coffee' } as User)
    })

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('new@pgh.coffee'))
  })
})
