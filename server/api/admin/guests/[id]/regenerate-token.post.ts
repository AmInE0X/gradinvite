import { uuidParamSchema } from '../../../../utils/validators'

/**
 * Regenerates the invitation token: the old link becomes invalid
 * (its hash no longer matches), a new encrypted token is stored,
 * and the invitation resets to pending.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = uuidParamSchema.safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid guest id' })
  }

  const token = generateInvitationToken()
  const db = getServiceSupabase()

  const { data, error } = await db
    .from('guests')
    .update({
      token_hash: token.hash,
      token_encrypted: token.encrypted,
      invitation_status: 'pending',
    })
    .eq('id', id.data)
    .select('*')
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Guest not found' })
  }

  await db.from('invitation_events').insert({ guest_id: id.data, event_type: 'link_regenerated' })

  return {
    guest: toPublicGuest(data as GuestRow),
    inviteUrl: buildInviteUrl(event, token.raw),
  }
})
