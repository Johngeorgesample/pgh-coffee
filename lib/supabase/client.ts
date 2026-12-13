import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseEnv } from './env'
import { notifyBrowserClientCreated } from './authBridge'

export function createClient() {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv()
  const client = createBrowserClient(supabaseUrl, supabaseAnonKey)
  notifyBrowserClientCreated(client)
  return client
}
