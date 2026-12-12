import { guestCreateSchema } from '../../../utils/validators'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const body = await readBody(event).catch(() => null)
  const parsed = guestCreateSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: firstZodIssue(parsed.error) })
  }

  const token = generateInvitationToken()
  const db = getServiceSupabase()
  const { data, error } = await db
    .from('guests')
    .insert({ ...parsed.data, token_hash: token.hash, token_encrypted: token.encrypted })
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }

  return {
    guest: toPublicGuest(data as GuestRow),
    inviteUrl: buildInviteUrl(event, token.raw),
  }
})
