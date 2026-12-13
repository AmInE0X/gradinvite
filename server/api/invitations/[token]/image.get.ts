import { sendGuestImage } from '../../../utils/images'
import { invitationTokenSchema } from '../../../utils/validators'

/**
 * Serves the personalized image of the guest identified by a valid invitation
 * token. Rate-limited, generic 404 for unknown tokens (no enumeration), and it
 * can never return another guest's image: the object path is read from that
 * guest's own row only.
 */
export default defineEventHandler(async (event) => {
  const token = invitationTokenSchema.safeParse(getRouterParam(event, 'token'))
  if (!token.success) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found' })
  }
  rateLimit(`invite-image:${getClientIp(event)}`, 30, 60 * 1000)

  const { data: guest, error } = await getServiceSupabase()
    .from('guests')
    .select('id, invitation_image_path')
    .eq('token_hash', tokenHash(token.data))
    .single()
  if (error || !guest?.invitation_image_path) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found' })
  }

  // Private bucket, short-lived client caching only.
  return sendGuestImage(event, guest.invitation_image_path, 'private, max-age=300')
})
