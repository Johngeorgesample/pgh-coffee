'use client'

import { ReactNode, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { EMAIL_FORM_STYLES, MIN_PASSWORD_LENGTH } from './authFormStyles'
import type { AuthMode } from './emailAuth'

interface EmailAuthFormProps {
  isAdvent: boolean
  mode: AuthMode
  email: string
  password: string
  idPrefix: string
  isLoading: boolean
  submitLabels: { signin: string; signup: string }
  statusBanners: ReactNode
  onEmailChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
  onSwitchMode: (mode: AuthMode) => void
}

const MODE_COPY: Record<
  AuthMode,
  { autoComplete: string; prompt: string; switchLabel: string; nextMode: AuthMode }
> = {
  signin: {
    autoComplete: 'current-password',
    prompt: "Don't have an account? ",
    switchLabel: 'Sign up',
    nextMode: 'signup',
  },
  signup: {
    autoComplete: 'new-password',
    prompt: 'Already have an account? ',
    switchLabel: 'Sign in',
    nextMode: 'signin',
  },
}

export default function EmailAuthForm({
  isAdvent,
  mode,
  email,
  password,
  idPrefix,
  isLoading,
  submitLabels,
  statusBanners,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onSwitchMode,
}: EmailAuthFormProps) {
  const [showPassword, setShowPassword] = useState(false)

  const styles = EMAIL_FORM_STYLES[isAdvent ? 'advent' : 'default']
  const copy = MODE_COPY[mode]
  const emailId = idPrefix ? `${idPrefix}-email` : 'email'
  const passwordId = idPrefix ? `${idPrefix}-password` : 'password'
  const submitBtnClass = `${styles.submitBase} ${isLoading ? styles.submitLoading : styles.submitIdle}`

  return (
    <>
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className={styles.dividerLine} />
        </div>
        <div className="relative flex justify-center">
          <span className={styles.dividerLabel}>Or continue with email</span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {statusBanners}

        <div>
          <label htmlFor={emailId} className={styles.label}>
            Email
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            required
            className={styles.input}
          />
        </div>

        <div>
          <div className={styles.passwordHeader}>
            <label htmlFor={passwordId} className={styles.passwordLabel}>
              Password
            </label>
            {mode === 'signup' && <span className="text-xs text-gray-500">Min. {MIN_PASSWORD_LENGTH} characters</span>}
          </div>
          <div className="relative">
            <input
              id={passwordId}
              type={showPassword ? 'text' : 'password'}
              autoComplete={copy.autoComplete}
              minLength={mode === 'signup' ? MIN_PASSWORD_LENGTH : undefined}
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              required
              className={`${styles.input} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-950"
            >
              {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={isLoading} className={submitBtnClass}>
          {isLoading ? 'Loading...' : submitLabels[mode]}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-600">
        {copy.prompt}
        <button type="button" onClick={() => onSwitchMode(copy.nextMode)} className={styles.switchButton}>
          {copy.switchLabel}
        </button>
      </p>
    </>
  )
}
