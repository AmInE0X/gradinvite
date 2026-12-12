import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

export const ADMIN_COOKIE_NAME = 'gradinvite_admin'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

/** Comma-separated allow-list in ADMIN_EMAILS. */
export function getAdminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )
}

function getSecret(): string {
  // SESSION_SECRET is preferred; fall back to the service-role key for local dev.
  return process.env.SESSION_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url')
}

export function createSessionToken(email: string): { token: string; maxAge: number } {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  ).toString('base64url')
  return { token: `${payload}.${sign(payload)}`, maxAge: SESSION_TTL_SECONDS }
}

export function verifySessionToken(token: string): { email: string } | null {
  if (!getSecret()) return null
  const dot = token.indexOf('.')
  if (dot <= 0) return null
  const payload = token.slice(0, dot)
  const signature = token.slice(dot + 1)
  const expected = Buffer.from(sign(payload))
  const provided = Buffer.from(signature)
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof data.email !== 'string' || typeof data.exp !== 'number') return null
    if (data.exp < Math.floor(Date.now() / 1000)) return null
    return { email: data.email }
  } catch {
    return null
  }
}

/**
 * Verify the session cookie AND the admin allow-list. Throws 401 on failure.
 * Every admin endpoint must call this — never rely on frontend guards.
 */
export function requireAdmin(event: H3Event): { email: string } {
  const token = getCookie(event, ADMIN_COOKIE_NAME) ?? ''
  const session = verifySessionToken(token)
  if (!session || !getAdminEmails().has(session.email.toLowerCase())) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
  return session
}
