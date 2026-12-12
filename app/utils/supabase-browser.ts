import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

/**
 * Browser-only Supabase anon client for the admin OAuth sign-in (GitHub).
 * Uses the PUBLIC url + anon key only. Sessions are not persisted client-side:
 * the OAuth access token is forwarded once to /api/auth/github, which verifies
 * it server-side and issues the HttpOnly admin cookie.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (!client) {
    const config = useRuntimeConfig()
    client = createClient(config.public.supabaseUrl, config.public.supabaseAnonKey, {
      auth: {
        persistSession: false,
        detectSessionInUrl: false,
        flowType: 'implicit',
      },
    })
  }
  return client
}
