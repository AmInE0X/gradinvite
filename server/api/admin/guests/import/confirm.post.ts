import { fetchExistingGuests, markDuplicates, parseGuestWorkbook, readGuestUpload } from '../../../../utils/excel'

/**
 * Step 2 of the import: the file is uploaded again and re-validated server-side
 * (the preview is never trusted). Only valid, non-duplicate rows are inserted,
 * each with a fresh invitation token.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const { buffer, filename } = await readGuestUpload(event)
  const rows = await parseGuestWorkbook(buffer, filename)
  const existing = await fetchExistingGuests()
  markDuplicates(rows, existing)

  const toInsert = rows.filter((r) => !r.errors.length && !r.duplicate)
  const inserted = toInsert.length
  const skippedDuplicates = rows.filter((r) => r.duplicate).length
  const skippedInvalid = rows.filter((r) => r.errors.length > 0).length

  const db = getServiceSupabase()
  const CHUNK = 500
  for (let i = 0; i < toInsert.length; i += CHUNK) {
    const chunk = toInsert.slice(i, i + CHUNK).map((row) => {
      const token = generateInvitationToken()
      return {
        first_name: row.first_name,
        last_name: row.last_name,
        phone: row.phone,
        email: row.email,
        max_attendees: row.max_attendees,
        token_hash: token.hash,
        token_encrypted: token.encrypted,
      }
    })
    const { error } = await db.from('guests').insert(chunk)
    if (error) {
      throw createError({ statusCode: 500, statusMessage: 'Database error during insert' })
    }
  }

  return { inserted, skippedDuplicates, skippedInvalid }
})
