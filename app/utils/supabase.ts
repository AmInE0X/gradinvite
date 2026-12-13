import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

/**
 * Browser-side Supabase client (anon key only — RLS applies).
 * Reads the public runtime config, which Nuxt fills from
 * NUXT_PUBLIC_SUPABASE_URL / NUXT_PUBLIC_SUPABASE_ANON_KEY.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  const config = useRuntimeConfig()
  const url = config.public.supabaseUrl
  const anonKey = config.public.supabaseAnonKey
  if (!url || !anonKey) {
    throw new Error('Supabase is not configured')
  }
  if (!client) {
    client = createClient(url, anonKey)
  }
  return client
}
