import { uuidParamSchema } from '../../../utils/validators'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const { error } = await getServiceSupabase()
    .from('guests')
    .delete()
    .eq('id', id.data)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }

  return { ok: true }
})
