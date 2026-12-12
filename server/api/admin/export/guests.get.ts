import ExcelJS from 'exceljs'

const FILTERS = {
  all: null,
  confirmed: 'confirmed',
  declined: 'declined',
  pending: 'pending',
} as const

/** Export guests to xlsx. Filter: all | confirmed | declined | pending (rsvp_status). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const filter = String(getQuery(event).filter ?? 'all')
  if (!(filter in FILTERS)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid filter' })
  }

  let request = getServiceSupabase().from('guests').select('*').order('created_at', { ascending: true })
  const status = FILTERS[filter as keyof typeof FILTERS]
  if (status) request = request.eq('rsvp_status', status)

  const { data, error } = await request
  if (error) throw createError({ statusCode: 500, statusMessage: 'Database error' })

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Guests')
  sheet.columns = [
    { header: 'first_name', key: 'first_name', width: 20 },
    { header: 'last_name', key: 'last_name', width: 20 },
    { header: 'phone', key: 'phone', width: 20 },
    { header: 'email', key: 'email', width: 28 },
    { header: 'rsvp_status', key: 'rsvp_status', width: 14 },
    { header: 'attendance_count', key: 'attendance_count', width: 17 },
    { header: 'max_attendees', key: 'max_attendees', width: 14 },
    { header: 'responded_at', key: 'responded_at', width: 24 },
    { header: 'created_at', key: 'created_at', width: 24 },
  ]
  for (const guest of data ?? []) {
    sheet.addRow({
      first_name: guest.first_name,
      last_name: guest.last_name,
      phone: guest.phone ?? '',
      email: guest.email ?? '',
      rsvp_status: guest.rsvp_status,
      attendance_count: guest.attendance_count,
      max_attendees: guest.max_attendees,
      responded_at: guest.responded_at ?? '',
      created_at: guest.created_at,
    })
  }

  const buffer = await workbook.xlsx.writeBuffer()
  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="gradinvite-guests-${filter}.xlsx"`)
  return Buffer.from(buffer as ArrayBuffer)
})
