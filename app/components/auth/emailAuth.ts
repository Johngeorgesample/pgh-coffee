import { createClient } from '@/lib/supabase/client'
import { getFaro } from '@/lib/faro'

export type AuthMode = 'signin' | 'signup'

export type EmailAuthResult =
  | { status: 'success' }
  | { status: 'confirmation_sent'; notice: string }
  | { status: 'error'; message: string; alreadyExists: boolean }

export function buildAuthCallbackUrl(next: string): string {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
}

function trackAuthEvent(event: 'User signed in' | 'User signed up') {
  fetch('/api/auth/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event }),
  })
}

export async function submitEmailAuth({
  mode,
  email,
  password,
  next,
}: {
  mode: AuthMode
  email: string
  password: string
  next: string
}): Promise<EmailAuthResult> {
  const supabase = createClient()

  if (mode === 'signin') {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      return { status: 'error', message: error.message, alreadyExists: false }
    }
    trackAuthEvent('User signed in')
    return { status: 'success' }
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: buildAuthCallbackUrl(next) },
  })

  if (error) {
    return {
      status: 'error',
      message: error.message,
      alreadyExists: error.code === 'user_already_exists',
    }
  }

  if (data.user?.identities?.length === 0) {
    return {
      status: 'error',
      message: 'An account with this email already exists. Please sign in instead.',
      alreadyExists: true,
    }
  }

  getFaro()?.api.pushEvent('account_created')

  if (data.user && !data.session) {
    return {
      status: 'confirmation_sent',
      notice: 'Please check your email to confirm your account before signing in.',
    }
  }

  trackAuthEvent('User signed up')
  return { status: 'success' }
}
