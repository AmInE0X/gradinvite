import { GUEST_IMAGE_BUCKET } from '../../../../utils/images'
import { uuidParamSchema } from '../../../../utils/validators'

/** Admin removal of a guest's personalized invitation image. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const db = getServiceSupabase()
  const { data: guest, error } = await db
    .from('guests')
    .select('id, invitation_image_path')
    .eq('id', id.data)
    .single()
  if (error || !guest) {
    throw createError({ statusCode: 404, statusMessage: 'Guest not found' })
  }
  if (!guest.invitation_image_path) {
    throw createError({ statusCode: 404, statusMessage: 'Guest has no image' })
  }

  const { error: removeError } = await db.storage
    .from(GUEST_IMAGE_BUCKET)
    .remove([guest.invitation_image_path])
  if (removeError) {
    // Keep the DB pointer so the admin can retry instead of orphaning the object.
    throw createError({ statusCode: 500, statusMessage: 'Image deletion failed' })
  }

  const { error: updateError } = await db
    .from('guests')
    .update({ invitation_image_path: null })
    .eq('id', id.data)
  if (updateError) {
    throw createError({ statusCode: 500, statusMessage: 'Image update failed' })
  }

  return { ok: true }
})
