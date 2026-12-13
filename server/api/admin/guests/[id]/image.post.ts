import { GUEST_IMAGE_BUCKET, GUEST_IMAGE_MAX_BYTES, detectImageMime, guestImageObjectPath } from '../../../../utils/images'
import { uuidParamSchema } from '../../../../utils/validators'

/**
 * Admin upload/replace of a guest's personalized invitation image.
 * Multipart form-data with a single "file" field. The object name is generated
 * server-side; the replaced object is deleted after the DB update succeeds.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file')
  if (!file?.data?.length) {
    throw createError({ statusCode: 400, statusMessage: 'No file provided' })
  }
  if (file.data.length > GUEST_IMAGE_MAX_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'File too large' })
  }
  const mime = detectImageMime(file.data)
  if (!mime) {
    throw createError({ statusCode: 415, statusMessage: 'Unsupported image type' })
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

  const path = guestImageObjectPath(id.data, mime)
  const { error: uploadError } = await db.storage
    .from(GUEST_IMAGE_BUCKET)
    .upload(path, file.data, { contentType: mime, upsert: false })
  if (uploadError) {
    throw createError({ statusCode: 500, statusMessage: 'Image upload failed' })
  }

  const { error: updateError } = await db
    .from('guests')
    .update({ invitation_image_path: path })
    .eq('id', id.data)
  if (updateError) {
    // Roll the orphaned object back so storage never keeps untracked uploads.
    await db.storage.from(GUEST_IMAGE_BUCKET).remove([path])
    throw createError({ statusCode: 500, statusMessage: 'Image update failed' })
  }

  // Cleanup of the replaced image, best effort.
  const previous = guest.invitation_image_path
  if (previous && previous !== path) {
    await db.storage.from(GUEST_IMAGE_BUCKET).remove([previous])
  }

  return { ok: true, invitation_image_path: path }
})
