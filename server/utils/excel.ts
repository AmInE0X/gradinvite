import ExcelJS from 'exceljs'
import { Readable } from 'node:stream'
import type { H3Event } from 'h3'

export const MAX_IMPORT_ROWS = 1000
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024 // 5 MB
export const ACCEPTED_EXTENSIONS = ['xlsx', 'csv'] as const

export interface ParsedGuestRow {
  rowNumber: number
  first_name: string
  last_name: string
  phone: string | null
  email: string | null
  max_attendees: number
  errors: string[]
  duplicate: boolean
}

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.')
  return parts.length > 1 ? (parts[parts.length - 1] ?? '') : ''
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim()
  }
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object') {
    if ('text' in value && 'hyperlink' in value) return String(value.text).trim() // hyperlink
    if ('richText' in value) return value.richText.map((r) => r.text).join('').trim()
    if ('result' in value) return cellToString(value.result ?? null) // formula
    if ('error' in value) return ''
  }
  return String(value).trim()
}

function validateRow(raw: {
  first_name: string
  last_name: string
  phone: string
  email: string
  max_attendees: string
}): { data: Omit<ParsedGuestRow, 'rowNumber' | 'errors' | 'duplicate'>; errors: string[] } {
  const errors: string[] = []
  const first_name = raw.first_name
  const last_name = raw.last_name

  if (!first_name) errors.push('first_name is required')
  else if (first_name.length > 100) errors.push('first_name too long (max 100)')

  if (!last_name) errors.push('last_name is required')
  else if (last_name.length > 100) errors.push('last_name too long (max 100)')

  const phone = raw.phone || null
  if (phone && phone.length > 30) errors.push('phone too long (max 30)')

  let email: string | null = raw.email ? raw.email.toLowerCase() : null
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('invalid email format')
    email = null
  } else if (email && email.length > 255) {
    errors.push('email too long (max 255)')
    email = null
  }

  let max_attendees = 2
  if (raw.max_attendees) {
    const parsed = Number.parseInt(raw.max_attendees, 10)
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 20) {
      errors.push('max_attendees must be a number between 1 and 20')
    } else {
      max_attendees = parsed
    }
  }

  return { data: { first_name, last_name, phone, email, max_attendees }, errors }
}

/** Parses and validates the guest workbook. Never throws for row-level problems — those go in row.errors. */
export async function parseGuestWorkbook(buffer: Buffer, filename: string): Promise<ParsedGuestRow[]> {
  const ext = getFileExtension(filename)
  if (!ACCEPTED_EXTENSIONS.includes(ext as (typeof ACCEPTED_EXTENSIONS)[number])) {
    throw createError({ statusCode: 400, statusMessage: 'Unsupported file type — use .xlsx or .csv' })
  }

  const workbook = new ExcelJS.Workbook()
  try {
    if (ext === 'csv') {
      // Override the default cell map: it coerces numeric-looking values and
      // would strip the leading zero from phone numbers like 0555123456.
      await workbook.csv.read(Readable.from(buffer), {
        map: (datum: unknown) => (datum === '' ? null : String(datum)),
      } as unknown as ExcelJS.CsvReadOptions)
    } else {
      await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer)
    }
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Malformed workbook — could not be read' })
  }

  const sheet = workbook.worksheets[0]
  if (!sheet) {
    throw createError({ statusCode: 400, statusMessage: 'Empty workbook' })
  }

  const headerRow = sheet.getRow(1)
  const colMap: Record<string, number> = {}
  headerRow.eachCell((cell, col) => {
    const name = cellToString(cell.value).toLowerCase().replace(/\s+/g, '_')
    if (['first_name', 'last_name', 'phone', 'email', 'max_attendees'].includes(name)) {
      colMap[name] = col
    }
  })
  if (!colMap.first_name || !colMap.last_name) {
    throw createError({ statusCode: 400, statusMessage: 'Missing required columns: first_name, last_name' })
  }

  const rows: ParsedGuestRow[] = []
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1 || rows.length >= MAX_IMPORT_ROWS) return
    const read = (name: string) => (colMap[name] ? cellToString(row.getCell(colMap[name]).value) : '')
    const raw = {
      first_name: read('first_name'),
      last_name: read('last_name'),
      phone: read('phone'),
      email: read('email'),
      max_attendees: read('max_attendees'),
    }
    if (!raw.first_name && !raw.last_name && !raw.phone && !raw.email) return // blank line
    const { data, errors } = validateRow(raw)
    rows.push({ rowNumber, ...data, errors, duplicate: false })
  })

  return rows
}

/**
 * Duplicate rule: same normalized email, or same first+last+phone.
 * Marks later duplicates within the file AND rows matching the existing DB rows.
 */
export function markDuplicates(rows: ParsedGuestRow[], existing: { email: string | null; first_name: string; last_name: string; phone: string | null }[]): number {
  const seen = new Set<string>()
  for (const guest of existing) {
    const key = duplicateKey(guest.email, guest.first_name, guest.last_name, guest.phone)
    if (key) seen.add(key)
  }

  let count = 0
  for (const row of rows) {
    const key = duplicateKey(row.email, row.first_name, row.last_name, row.phone)
    if (key && seen.has(key)) {
      row.duplicate = true
      count += 1
    } else if (key) {
      seen.add(key)
    }
  }
  return count
}

function duplicateKey(email: string | null, firstName: string, lastName: string, phone: string | null): string | null {
  if (email) return `e:${email}`
  if (phone) return `p:${firstName.trim().toLowerCase()}|${lastName.trim().toLowerCase()}|${phone.replace(/\s+/g, '')}`
  return null
}

/** Extracts and size-gates the uploaded file from the multipart request. */
export async function readGuestUpload(event: H3Event): Promise<{ buffer: Buffer; filename: string }> {
  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file')
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Missing file' })
  if (file.data.length === 0) throw createError({ statusCode: 400, statusMessage: 'Empty file' })
  if (file.data.length > MAX_IMPORT_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'File too large (max 5 MB)' })
  }
  return { buffer: Buffer.from(file.data), filename: file.filename ?? '' }
}

/** Loads the minimal fields needed for duplicate detection from the DB. */
export async function fetchExistingGuests(): Promise<
  { email: string | null; first_name: string; last_name: string; phone: string | null }[]
> {
  const { data, error } = await getServiceSupabase()
    .from('guests')
    .select('email, first_name, last_name, phone')
  if (error) throw createError({ statusCode: 500, statusMessage: 'Database error' })
  return data ?? []
}
