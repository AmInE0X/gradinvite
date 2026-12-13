import { sendGuestImage } from '../../../../utils/images'
import { uuidParamSchema } from '../../../../utils/validators'

/** Admin preview of a guest's current invitation image. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const { data: guest, error } = await getServiceSupabase()
    .from('guests')
    .select('id, invitation_image_path')
    .eq('id', id.data)
    .single()
  if (error || !guest?.invitation_image_path) {
    throw createError({ statusCode: 404, statusMessage: 'Guest has no image' })
  }

  return sendGuestImage(event, guest.invitation_image_path, 'no-store')
})
