/** Public event preview data for the landing page — no guest or admin fields. */
export default defineEventHandler(async (event) => {
  rateLimit(`event:${getClientIp(event)}`, 60, 60 * 1000)

  const { data, error } = await getServiceSupabase()
    .from('event_settings')
    .select(
      'event_name_ar, event_name_fr, description_ar, description_fr, event_date, venue_ar, venue_fr, venue_address, cover_image',
    )
    .limit(1)
    .maybeSingle()

  if (error) throw createError({ statusCode: 500, statusMessage: 'Database error' })
  return { event: data ?? null }
})
