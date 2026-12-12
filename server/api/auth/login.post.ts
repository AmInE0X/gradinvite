import { loginSchema } from '../../utils/validators'

export default defineEventHandler(async (event) => {
  // 5 attempts per IP per 15 minutes — protects the allow-listed accounts
  // from credential stuffing.
  rateLimit(`login:${getClientIp(event)}`, 5, 15 * 60 * 1000)

  const body = await readBody(event).catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    // Same message for invalid input and wrong credentials: no account enumeration.
    throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' })
  }

  const { email, password } = parsed.data
  if (!getAdminEmails().has(email)) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' })
  }

  const supabase = getServiceSupabase()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' })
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
