'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { User, SupabaseClient } from '@supabase/supabase-js'
import { onBrowserClientCreated } from '@/lib/supabase/authBridge'

type AuthContextType = {
  user: User | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {},
})

const SUPABASE_AUTH_COOKIE = /(?:^|;\s*)sb-[^=]*-auth-token/

export function hasSupabaseAuthCookie(cookie = typeof document !== 'undefined' ? document.cookie : '') {
  return SUPABASE_AUTH_COOKIE.test(cookie)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null)

  useEffect(() => {
    onBrowserClientCreated(client => {
      setSupabase(prev => prev ?? client)
    })

    // Avoid downloading @supabase/supabase-js (~44 KB gz) on anonymous loads
    // when no session cookie exists. AuthForm notifies us via authBridge if the
    // user signs in here; a sign-in from another tab shows up as a new cookie
    // when this tab regains focus.
    let requested = false
    const loadClientIfSignedIn = () => {
      if (requested || !hasSupabaseAuthCookie()) return
      requested = true
      import('@/lib/supabase/client')
        .then(({ createClient }) => {
          const client = createClient()
          setSupabase(prev => prev ?? client)
        })
        .catch(error => {
          if (process.env.NODE_ENV !== 'production') {
            console.error('Failed to initialize Supabase client:', error)
          }
          setLoading(false)
        })
    }

    if (!hasSupabaseAuthCookie()) setLoading(false)
    loadClientIfSignedIn()
    window.addEventListener('focus', loadClientIfSignedIn)
    document.addEventListener('visibilitychange', loadClientIfSignedIn)

    return () => {
      onBrowserClientCreated(null)
      window.removeEventListener('focus', loadClientIfSignedIn)
      document.removeEventListener('visibilitychange', loadClientIfSignedIn)
    }
  }, [])

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
  }

  return <AuthContext.Provider value={{ user, loading, signOut }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
