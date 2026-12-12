import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(128),
})

const emptyToUndefined = (v: unknown) =>
  typeof v === 'string' && v.trim() === '' ? undefined : v

export const guestCreateSchema = z.object({
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().min(1).max(100),
  phone: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(30).optional(),
  ).transform((v) => v ?? null),
  email: z.preprocess(
    emptyToUndefined,
    z.string().trim().toLowerCase().email().max(255).optional(),
  ).transform((v) => v ?? null),
  max_attendees: z.coerce.number().int().min(1).max(20).default(2),
})

export const guestUpdateSchema = guestCreateSchema.partial().extend({
  invitation_status: z.enum(['pending', 'sent', 'viewed']).optional(),
})

export const uuidParamSchema = z.string().uuid()

export const rsvpSchema = z.object({
  status: z.enum(['confirmed', 'declined']),
  attendance_count: z.coerce.number().int().min(1).max(20).optional(),
  note: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000).optional(),
  ).transform((v) => v ?? null),
})

export const invitationTokenSchema = z.string().regex(/^[0-9a-f]{64}$/, 'Invalid token')

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max).optional()).transform((v) => v ?? null)

export const settingsSchema = z.object({
  event_name: z.string().trim().min(1).max(200),
  event_name_ar: optionalText(200),
  event_name_fr: optionalText(200),
  description_ar: optionalText(2000),
  description_fr: optionalText(2000),
  event_date: z.preprocess(emptyToUndefined, z.string().optional())
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), 'Invalid date')
    .transform((v) => v ?? null),
  venue_ar: optionalText(200),
  venue_fr: optionalText(200),
  venue_address: optionalText(300),
  cover_image: optionalText(500),
  allow_rsvp_update: z.boolean().default(true),
  default_max_attendees: z.coerce.number().int().min(1).max(20).default(2),
})

export function firstZodIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Invalid input'
}
