import type { H3Event } from 'h3'

export interface GuestRow {
  id: string
  first_name: string
  last_name: string
  phone: string | null
  email: string | null
  token_hash: string
  token_encrypted: string | null
  invitation_status: 'pending' | 'sent' | 'viewed'
  rsvp_status: 'pending' | 'confirmed' | 'declined'
  attendance_count: number
  max_attendees: number
  rsvp_note: string | null
  invitation_image_path: string | null
  responded_at: string | null
  created_at: string
  updated_at: string
}

/** Shape returned to the admin UI — never includes token_hash/token_encrypted. */
export type PublicGuest = Omit<GuestRow, 'token_hash' | 'token_encrypted'>

export function toPublicGuest(row: GuestRow): PublicGuest {
  const { token_hash: _h, token_encrypted: _e, ...rest } = row
  return rest
}

export function buildInviteUrl(event: H3Event, rawToken: string): string {
  const siteUrl = (useRuntimeConfig(event).public.siteUrl || 'http://localhost:3000').replace(/\/$/, '')
  return `${siteUrl}/invite/${rawToken}`
}
