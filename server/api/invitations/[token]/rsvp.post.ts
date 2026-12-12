import { invitationTokenSchema, rsvpSchema } from '../../../utils/validators'

/** Public RSVP submission. Rate-limited, validated, honours the allow_rsvp_update policy. */
export default defineEventHandler(async (event) => {
  const token = invitationTokenSchema.safeParse(getRouterParam(event, 'token'))
  if (!token.success) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found' })
  }
  rateLimit(`rsvp:${getClientIp(event)}`, 10, 10 * 60 * 1000)

  const body = await readBody(event).catch(() => null)
  const parsed = rsvpSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid RSVP data' })
  }

  const db = getServiceSupabase()
  const { data: guest, error } = await db
    .from('guests')
    .select('id, rsvp_status, max_attendees, responded_at')
    .eq('token_hash', tokenHash(token.data))
    .single()

  if (error || !guest) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found' })
  }

  const { data: settings } = await db.from('event_settings').select('allow_rsvp_update').limit(1).maybeSingle()
  const allowUpdate = settings?.allow_rsvp_update ?? true

  if (guest.responded_at && !allowUpdate) {
    throw createError({ statusCode: 409, statusMessage: 'RSVP already submitted' })
  }

  const status = parsed.data.status
  const attendanceCount =
    status === 'confirmed'
      ? Math.min(Math.max(parsed.data.attendance_count ?? 1, 1), guest.max_attendees)
      : 0

  const { data: updated, error: updateError } = await db
    .from('guests')
    .update({
      rsvp_status: status,
      attendance_count: attendanceCount,
      rsvp_note: parsed.data.note,
      responded_at: new Date().toISOString(),
    })
    .eq('id', guest.id)
    .select('id, first_name, last_name, rsvp_status, attendance_count, rsvp_note, max_attendees, responded_at')
    .single()

  if (updateError || !updated) {
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }

  await db.from('invitation_events').insert({
    guest_id: guest.id,
    event_type: status === 'confirmed' ? 'rsvp_confirmed' : 'rsvp_declined',
  })

  return { guest: updated }
})
