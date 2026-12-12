import { guestUpdateSchema, uuidParamSchema } from '../../../utils/validators'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const body = await readBody(event).catch(() => null)
  const parsed = guestUpdateSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: firstZodIssue(parsed.error) })
  }

  const { data, error } = await getServiceSupabase()
    .from('guests')
    .update(parsed.data)
    .eq('id', id.data)
    .select('*')
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Guest not found' })
  }

  return { guest: toPublicGuest(data as GuestRow) }
})
