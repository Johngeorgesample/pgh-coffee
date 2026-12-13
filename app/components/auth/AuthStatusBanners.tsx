'use client'

import { Mail } from 'lucide-react'

interface AuthStatusBannersProps {
  isAdvent: boolean
  error: string | null
  alreadyExists: boolean
  notice: string | null
  confirmDetail?: string
  onSwitchToSignIn: () => void
}

export default function AuthStatusBanners({
  isAdvent,
  error,
  alreadyExists,
  notice,
  confirmDetail,
  onSwitchToSignIn,
}: AuthStatusBannersProps) {
  return (
    <>
      {error && (
        <div
          role="alert"
          className={
            isAdvent
              ? 'rounded-lg border-2 border-red-700 bg-red-50 p-3 text-sm text-red-900 flex flex-wrap items-center justify-between gap-2'
              : 'bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600 flex flex-wrap items-center justify-between gap-2'
          }
        >
          <span>{error}</span>
          {alreadyExists && (
            <button
              type="button"
              onClick={onSwitchToSignIn}
              className={
                isAdvent
                  ? 'font-bold underline decoration-2 underline-offset-2 text-red-950 hover:text-black'
                  : 'font-semibold underline underline-offset-2 text-red-700 hover:text-red-900'
              }
            >
              Sign in instead
            </button>
          )}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={
            isAdvent
              ? 'rounded-lg border-2 border-gray-950 bg-yellow-50 p-3.5 text-sm text-gray-950'
              : 'rounded-lg border border-yellow-300 bg-yellow-50 p-3.5 text-sm text-gray-900'
          }
        >
          <div className="flex items-start gap-2.5">
            <Mail className="mt-0.5 size-4 shrink-0 text-gray-950" strokeWidth={2.5} aria-hidden="true" />
            <div>
              <p className="font-semibold text-gray-950">{notice}</p>
              {confirmDetail && <p className="mt-1 text-xs leading-relaxed text-gray-700">{confirmDetail}</p>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
