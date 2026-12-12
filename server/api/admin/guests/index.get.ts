export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const query = getQuery(event)
  const page = Math.max(1, Number.parseInt(String(query.page ?? ''), 10) || 1)
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(query.pageSize ?? ''), 10) || 25))
  // Strip characters that would break PostgREST's or= filter syntax
  const search = String(query.q ?? '').replace(/[,()*]/g, '').trim()
  const rsvp = ['pending', 'confirmed', 'declined'].includes(String(query.rsvp)) ? String(query.rsvp) : null
  const invitation = ['pending', 'sent', 'viewed'].includes(String(query.invitation)) ? String(query.invitation) : null

  const db = getServiceSupabase()
  let request = db.from('guests').select('*', { count: 'exact' })
  if (search) {
    request = request.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%`)
  }
  if (rsvp) request = request.eq('rsvp_status', rsvp)
  if (invitation) request = request.eq('invitation_status', invitation)

  const { data, error, count } = await request
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }

  return {
    items: (data as GuestRow[]).map(toPublicGuest),
    total: count ?? 0,
    page,
    pageSize,
  }
})
