import { invitationTokenSchema } from '../../utils/validators'

/**
 * Public invitation lookup. Rate-limited, generic 404 for unknown tokens
 * (prevents enumeration), logs a 'viewed' event per load.
 */
export default defineEventHandler(async (event) => {
  const token = invitationTokenSchema.safeParse(getRouterParam(event, 'token'))
  if (!token.success) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found' })
  }
  rateLimit(`invite:${getClientIp(event)}`, 30, 60 * 1000)

  const db = getServiceSupabase()
  const { data: guest, error } = await db
    .from('guests')
    .select('id, first_name, last_name, invitation_status, rsvp_status, attendance_count, rsvp_note, max_attendees, responded_at, invitation_image_path')
    .eq('token_hash', tokenHash(token.data))
    .single()

  if (error || !guest) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found' })
  }

  if (guest.invitation_status !== 'viewed') {
    await db.from('guests').update({ invitation_status: 'viewed' }).eq('id', guest.id)
  }
  await db.from('invitation_events').insert({ guest_id: guest.id, event_type: 'viewed' })

  const { data: settings } = await db.from('event_settings').select('*').limit(1).maybeSingle()

  return {
    guest: {
      first_name: guest.first_name,
      last_name: guest.last_name,
      rsvp_status: guest.rsvp_status,
      attendance_count: guest.attendance_count,
      rsvp_note: guest.rsvp_note,
      max_attendees: guest.max_attendees,
      responded_at: guest.responded_at,
      has_image: Boolean(guest.invitation_image_path),
    },
    event: settings,
    serverTime: new Date().toISOString(),
  }
})
