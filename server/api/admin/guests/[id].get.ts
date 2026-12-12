import { uuidParamSchema } from '../../../utils/validators'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const { data, error } = await getServiceSupabase()
    .from('guests')
    .select('*')
    .eq('id', id.data)
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Guest not found' })
  }

  return { guest: toPublicGuest(data as GuestRow) }
})
