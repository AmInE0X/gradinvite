import { fetchExistingGuests, markDuplicates, parseGuestWorkbook, readGuestUpload } from '../../../../utils/excel'

/** Step 1 of the import: parse + validate the file, return rows for preview. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const { buffer, filename } = await readGuestUpload(event)
  const rows = await parseGuestWorkbook(buffer, filename)
  const existing = await fetchExistingGuests()
  const duplicates = markDuplicates(rows, existing)

  return {
    rows,
    summary: {
      total: rows.length,
      valid: rows.filter((r) => !r.errors.length && !r.duplicate).length,
      duplicates,
      invalid: rows.filter((r) => r.errors.length > 0).length,
    },
  }
})
