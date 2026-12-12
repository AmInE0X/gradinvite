export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const supabase = getServiceSupabase()

  // All statistics are computed from the database — nothing is hardcoded.
  async function guestsCount(eq?: { column: string; value: string }) {
    let q = supabase.from('guests').select('*', { count: 'exact', head: true })
    if (eq) q = q.eq(eq.column, eq.value)
    const { count, error } = await q
    if (error) throw createError({ statusCode: 500, statusMessage: 'Database error' })
    return count ?? 0
  }

  const [total, confirmed, declined, viewed, sent, attendeesRes, activityRes] = await Promise.all([
    guestsCount(),
    guestsCount({ column: 'rsvp_status', value: 'confirmed' }),
    guestsCount({ column: 'rsvp_status', value: 'declined' }),
    guestsCount({ column: 'invitation_status', value: 'viewed' }),
    guestsCount({ column: 'invitation_status', value: 'sent' }),
    supabase.from('guests').select('attendance_count').eq('rsvp_status', 'confirmed'),
    supabase
      .from('invitation_events')
      .select('event_type, created_at')
      .in('event_type', ['viewed', 'rsvp_confirmed', 'rsvp_declined'])
      .gte('created_at', new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()),
  ])

  if (attendeesRes.error || activityRes.error) {
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }

  const attendees = (attendeesRes.data ?? []).reduce((sum, row) => sum + (row.attendance_count ?? 0), 0)

  // Bucket the last 14 days (UTC) of invitation activity.
  const days: string[] = []
  const byDay = new Map<string, { viewed: number; confirmed: number; declined: number }>()
  for (let i = 13; i >= 0; i--) {
    const key = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    days.push(key)
    byDay.set(key, { viewed: 0, confirmed: 0, declined: 0 })
  }
  for (const row of activityRes.data ?? []) {
    const key = String(row.created_at).slice(0, 10)
    const bucket = byDay.get(key)
    if (!bucket) continue
    if (row.event_type === 'viewed') bucket.viewed++
    else if (row.event_type === 'rsvp_confirmed') bucket.confirmed++
    else if (row.event_type === 'rsvp_declined') bucket.declined++
  }

  const responded = confirmed + declined

  return {
    totals: {
      guests: total,
      confirmed,
      declined,
      pending: Math.max(0, total - responded),
      viewed,
      sent,
      attendees,
    },
    responseRate: total > 0 ? Math.round((responded / total) * 100) : null,
    activity: days.map((date) => ({ date, ...byDay.get(date)! })),
  }
})
