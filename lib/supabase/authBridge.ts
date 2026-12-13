import type { SupabaseClient } from '@supabase/supabase-js'

type Listener = (client: SupabaseClient) => void

let listener: Listener | null = null

export function onBrowserClientCreated(fn: Listener | null) {
  listener = fn
}

export function notifyBrowserClientCreated(client: SupabaseClient) {
  listener?.(client)
}
