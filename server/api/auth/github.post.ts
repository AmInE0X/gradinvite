import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  rateLimit(`github:${getClientIp(event)}`, 10, 15 * 60 * 1000)

  const body = await readBody(event).catch(() => null)
  const accessToken = typeof (body as { access_token?: unknown } | null)?.access_token === 'string'
    ? (body as { access_token: string }).access_token
    : ''
  if (!accessToken || accessToken.length > 4096) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid session' })
  }

  // Verify the OAuth token against Supabase Auth (server-side only).
  const url = process.env.NUXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    throw createError({ statusCode: 500, statusMessage: 'Supabase not configured' })
  }
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } })
  const { data, error } = await supabase.auth.getUser(accessToken)
  const email = data?.user?.email?.toLowerCase()
  if (error || !email) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid session' })
  }

  // Same allow-list as the password login.
  if (!getAdminEmails().has(email)) {
    // data.email tells the authenticated caller WHICH address was rejected
    // (their own identity — safe to reveal) so it can be allow-listed.
    throw createError({ statusCode: 403, statusMessage: 'Not an admin', data: { email } })
  }

  const { token, maxAge } = createSessionToken(email)
  setCookie(event, ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })

  return { ok: true }
})
