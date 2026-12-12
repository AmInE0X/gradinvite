import { describe, expect, it } from 'vitest'
import {
  guestCreateSchema,
  invitationTokenSchema,
  loginSchema,
  rsvpSchema,
  settingsSchema,
} from '../../server/utils/validators'

describe('loginSchema', () => {
  it('accepts and normalizes credentials', () => {
    const parsed = loginSchema.parse({ email: '  Admin@Example.COM ', password: 'password123' })
    expect(parsed.email).toBe('admin@example.com')
    expect(parsed.password).toBe('password123')
  })

  it('rejects a bad email or short password', () => {
    expect(loginSchema.safeParse({ email: 'nope', password: 'password123' }).success).toBe(false)
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(false)
  })
})

describe('guestCreateSchema', () => {
  it('applies defaults and null transforms', () => {
    const parsed = guestCreateSchema.parse({ first_name: ' Ahmed ', last_name: 'Benali' })
    expect(parsed.first_name).toBe('Ahmed')
    expect(parsed.phone).toBeNull()
    expect(parsed.email).toBeNull()
    expect(parsed.max_attendees).toBe(2)
  })

  it('coerces string numbers and lowercases the email', () => {
    const parsed = guestCreateSchema.parse({
      first_name: 'Sara',
      last_name: 'Kaci',
      phone: '  ',
      email: 'SARA@Example.com',
      max_attendees: '4',
    })
    expect(parsed.phone).toBeNull()
    expect(parsed.email).toBe('sara@example.com')
    expect(parsed.max_attendees).toBe(4)
  })

  it('rejects out-of-range max_attendees and empty names', () => {
    expect(
      guestCreateSchema.safeParse({ first_name: 'A', last_name: 'B', max_attendees: 21 }).success,
    ).toBe(false)
    expect(guestCreateSchema.safeParse({ first_name: ' ', last_name: 'B' }).success).toBe(false)
  })
})

describe('rsvpSchema', () => {
  it('accepts confirmed with attendees and note', () => {
    const parsed = rsvpSchema.parse({ status: 'confirmed', attendance_count: '3', note: ' héllo ' })
    expect(parsed).toEqual({ status: 'confirmed', attendance_count: 3, note: 'héllo' })
  })

  it('turns an empty note into null', () => {
    expect(rsvpSchema.parse({ status: 'declined', note: '   ' }).note).toBeNull()
  })

  it('rejects a bad status or oversized attendance_count', () => {
    expect(rsvpSchema.safeParse({ status: 'maybe' }).success).toBe(false)
    expect(rsvpSchema.safeParse({ status: 'confirmed', attendance_count: 50 }).success).toBe(false)
  })
})

describe('invitationTokenSchema', () => {
  it('accepts exactly 64 lowercase hex chars', () => {
    expect(invitationTokenSchema.safeParse('ab'.repeat(32)).success).toBe(true)
  })

  it('rejects wrong length, uppercase, and non-hex', () => {
    expect(invitationTokenSchema.safeParse('ab'.repeat(31)).success).toBe(false)
    expect(invitationTokenSchema.safeParse('AB'.repeat(32)).success).toBe(false)
    expect(invitationTokenSchema.safeParse(`${'g'.repeat(63)}a`).success).toBe(false)
    expect(invitationTokenSchema.safeParse(`${'ab'.repeat(32)}; DROP TABLE guests`).success).toBe(false)
  })
})

describe('settingsSchema', () => {
  it('applies defaults and accepts a valid ISO date', () => {
    const parsed = settingsSchema.parse({
      event_name: 'Graduation',
      event_date: '2026-07-05T16:00:00.000Z',
    })
    expect(parsed.event_date).toBe('2026-07-05T16:00:00.000Z')
    expect(parsed.allow_rsvp_update).toBe(true)
    expect(parsed.default_max_attendees).toBe(2)
    expect(parsed.description_ar).toBeNull()
  })

  it('accepts a missing date as null and rejects an invalid one', () => {
    expect(settingsSchema.parse({ event_name: 'X' }).event_date).toBeNull()
    expect(settingsSchema.safeParse({ event_name: 'X', event_date: 'not-a-date' }).success).toBe(false)
  })
})
