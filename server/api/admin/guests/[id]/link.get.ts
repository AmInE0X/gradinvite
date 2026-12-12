import { uuidParamSchema } from '../../../../utils/validators'

/** Decrypts the stored token and returns the shareable invitation URL. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const { data, error } = await getServiceSupabase()
    .from('guests')
    .select('token_encrypted')
    .eq('id', id.data)
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Guest not found' })
  }
  if (!data.token_encrypted) {
    throw createError({ statusCode: 409, statusMessage: 'No recoverable token — regenerate the link' })
  }

  const raw = decryptToken(data.token_encrypted)
  return { inviteUrl: buildInviteUrl(event, raw) }
})
