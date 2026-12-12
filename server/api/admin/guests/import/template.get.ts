import ExcelJS from 'exceljs'

/** Downloadable import template with the exact expected columns. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Guests')
  sheet.columns = [
    { header: 'first_name', key: 'first_name', width: 20 },
    { header: 'last_name', key: 'last_name', width: 20 },
    { header: 'phone', key: 'phone', width: 20 },
    { header: 'email', key: 'email', width: 28 },
    { header: 'max_attendees', key: 'max_attendees', width: 15 },
  ]
  sheet.addRow({ first_name: 'Ahmed', last_name: 'Benali', phone: '+213555000000', email: 'ahmed@example.com', max_attendees: 2 })
  sheet.addRow({ first_name: 'Fatima', last_name: 'Zahra', phone: '', email: '', max_attendees: 4 })

  const buffer = await workbook.xlsx.writeBuffer()
  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', 'attachment; filename="gradinvite-guests-template.xlsx"')
  return Buffer.from(buffer as ArrayBuffer)
})
