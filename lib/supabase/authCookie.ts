const SUPABASE_AUTH_COOKIE = /(?:^|;\s*)sb-[^=]*-auth-token/

export function hasSupabaseAuthCookie(cookie = typeof document !== 'undefined' ? document.cookie : '') {
  return SUPABASE_AUTH_COOKIE.test(cookie)
}
