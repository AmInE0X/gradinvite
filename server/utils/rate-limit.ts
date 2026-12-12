import type { H3Event } from 'h3'

const buckets = new Map<string, { count: number; resetAt: number }>()

/**
 * Fixed-window in-memory rate limiter. Adequate for a single Node server;
 * swap for a shared store (e.g. Redis) if the app is scaled horizontally.
 */
export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now()
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return
  }
  bucket.count += 1
  if (bucket.count > limit) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many requests',
      data: { retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) },
    })
  }
}

export function getClientIp(event: H3Event): string {
  return (
    getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim() ||
    getRequestHeader(event, 'x-real-ip') ||
    'unknown'
  )
}
