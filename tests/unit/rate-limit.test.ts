import { afterEach, describe, expect, it, vi } from 'vitest'
import { rateLimit } from '../../server/utils/rate-limit'

describe('rateLimit', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('allows up to the limit and throws 429 beyond it', () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)

    for (let i = 0; i < 3; i++) {
      expect(() => rateLimit('ip:1.2.3.4', 3, 60_000)).not.toThrow()
    }
    expect(() => rateLimit('ip:1.2.3.4', 3, 60_000)).toThrowError(
      expect.objectContaining({ statusCode: 429 }),
    )
  })

  it('keys are independent', () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)

    expect(() => rateLimit('ip:a', 1, 60_000)).not.toThrow()
    expect(() => rateLimit('ip:b', 1, 60_000)).not.toThrow()
    expect(() => rateLimit('ip:a', 1, 60_000)).toThrowError(
      expect.objectContaining({ statusCode: 429 }),
    )
  })

  it('resets after the window passes', () => {
    vi.useFakeTimers()
    vi.setSystemTime(20_000)

    expect(() => rateLimit('ip:c', 1, 5_000)).not.toThrow()
    expect(() => rateLimit('ip:c', 1, 5_000)).toThrowError(
      expect.objectContaining({ statusCode: 429 }),
    )

    vi.setSystemTime(26_000) // past resetAt
    expect(() => rateLimit('ip:c', 1, 5_000)).not.toThrow()
  })
})
