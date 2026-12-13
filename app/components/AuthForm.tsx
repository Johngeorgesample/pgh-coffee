'use client'

import { useState } from 'react'
import { Mail } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthStatusBanners from './auth/AuthStatusBanners'
import EmailAuthForm from './auth/EmailAuthForm'
import GoogleSignInButton from './auth/GoogleSignInButton'
import { buildAuthCallbackUrl, submitEmailAuth, type AuthMode } from './auth/emailAuth'

interface AuthFormProps {
  onSuccess: () => void
  idPrefix?: string
  next?: string
  initialMode?: AuthMode
  variant?: 'default' | 'advent'
  collapseEmail?: boolean
  googleLabel?: string
  expandedGoogleLabel?: string
  submitLabels?: { signin: string; signup: string }
  confirmDetail?: string
  onModeChange?: (mode: AuthMode) => void
  onConfirmationSent?: () => void
}

export default function AuthForm({
  onSuccess,
  idPrefix = '',
  next = '/',
  initialMode = 'signin',
  variant = 'default',
  collapseEmail = false,
  googleLabel = 'Continue with Google',
  expandedGoogleLabel = 'Continue with Google',
  submitLabels = { signin: 'Sign in', signup: 'Sign up' },
  confirmDetail,
  onModeChange,
  onConfirmationSent,
}: AuthFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailExpanded, setEmailExpanded] = useState(!collapseEmail)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [alreadyExists, setAlreadyExists] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [mode, setMode] = useState<AuthMode>(initialMode)

  const isAdvent = variant === 'advent'
  const isCollapsed = collapseEmail && !emailExpanded

  const clearFeedback = () => {
    setError(null)
    setAlreadyExists(false)
    setNotice(null)
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    clearFeedback()
    onModeChange?.(nextMode)
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    clearFeedback()

    try {
      const result = await submitEmailAuth({ mode, email, password, next })
      if (result.status === 'error') {
        setAlreadyExists(result.alreadyExists)
        setError(result.message)
        return
      }
      if (result.status === 'confirmation_sent') {
        setNotice(result.notice)
        onConfirmationSent?.()
        return
      }
      onSuccess()
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    clearFeedback()
    const supabase = createClient()
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: buildAuthCallbackUrl(next) },
    })
    if (oauthError) setError(oauthError.message)
  }

  const statusBanners = (
    <AuthStatusBanners
      isAdvent={isAdvent}
      error={error}
      alreadyExists={alreadyExists}
      notice={notice}
      confirmDetail={confirmDetail}
      onSwitchToSignIn={() => switchMode('signin')}
    />
  )

  return (
    <>
      <GoogleSignInButton
        isAdvent={isAdvent}
        isCollapsed={isCollapsed}
        label={isCollapsed ? googleLabel : expandedGoogleLabel}
        onClick={handleGoogleSignIn}
      />

      {isCollapsed ? (
        <>
          {(error || notice) && <div className="mt-4 space-y-3">{statusBanners}</div>}
          <button
            type="button"
            onClick={() => setEmailExpanded(true)}
            className={
              isAdvent
                ? 'mt-3 w-full flex items-center justify-center gap-2 rounded-lg border-2 border-gray-950 bg-white hover:bg-gray-50 py-2.5 px-4 text-sm font-bold text-gray-950 transition-colors'
                : 'mt-3 w-full flex items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-sm font-medium text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50'
            }
          >
            <Mail className="size-4" strokeWidth={2.25} aria-hidden="true" />
            Continue with email
          </button>
          <p className="mt-4 text-center text-xs text-gray-500">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setEmailExpanded(true)
                switchMode('signin')
              }}
              className="font-bold text-gray-950 underline underline-offset-2"
            >
              Sign in with email
            </button>
          </p>
        </>
      ) : (
        <EmailAuthForm
          isAdvent={isAdvent}
          mode={mode}
          email={email}
          password={password}
          idPrefix={idPrefix}
          isLoading={isLoading}
          submitLabels={submitLabels}
          statusBanners={statusBanners}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSubmit={handleEmailAuth}
          onSwitchMode={switchMode}
        />
      )}
    </>
  )
}
