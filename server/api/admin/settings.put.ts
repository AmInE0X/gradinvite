import { settingsSchema } from '../../utils/validators'

/** Upsert of the single event_settings row. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const body = await readBody(event).catch(() => null)
  const parsed = settingsSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: firstZodIssue(parsed.error) })
  }

  const db = getServiceSupabase()
  const { data: existing } = await db.from('event_settings').select('id').limit(1).maybeSingle()

  const { data, error } = existing?.id
    ? await db.from('event_settings').update(parsed.data).eq('id', existing.id).select('*').single()
    : await db.from('event_settings').insert(parsed.data).select('*').single()

  if (error || !data) throw createError({ statusCode: 500, statusMessage: 'Database error' })
  return { settings: data }
})
