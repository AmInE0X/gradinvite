export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { data, error } = await getServiceSupabase().from('event_settings').select('*').limit(1).maybeSingle()
  if (error) throw createError({ statusCode: 500, statusMessage: 'Database error' })
  return { settings: data ?? null }
})
