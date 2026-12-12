import { describe, expect, it } from 'vitest'
import {
  getFileExtension,
  markDuplicates,
  parseGuestWorkbook,
  type ParsedGuestRow,
} from '../../server/utils/excel'

const CSV = [
  'first_name,last_name,phone,email,max_attendees',
  'Ahmed,Benali,0555123456,AHMED@example.com,4',
  'Sara,Kaci,,sara.kaci@example.com,',
  ' Omar , Tazi,0666778899,not-an-email,9',
  ',NoFirst,,missing@x.com,2',
  'Leila,Haddad,',
  'Ahmed,Benali,0555123456,ahmed@example.com,1',
  '',
].join('\n')

async function parseCsv(content: string, filename = 'guests.csv') {
  return parseGuestWorkbook(Buffer.from(content, 'utf8'), filename)
}

describe('getFileExtension', () => {
  it('returns the lowercase extension or empty string', () => {
    expect(getFileExtension('List.XLSX')).toBe('xlsx')
    expect(getFileExtension('noext')).toBe('')
    expect(getFileExtension('a.b.csv')).toBe('csv')
  })
})

describe('parseGuestWorkbook (CSV)', () => {
  it('parses, trims, and normalizes rows', async () => {
    const rows = await parseCsv(CSV)
    // rows: Ahmed, Sara, Omar, ",NoFirst", Leila, duplicate-Ahmed (blank line skipped)
    expect(rows).toHaveLength(6)
    expect(rows[0]).toMatchObject({
      first_name: 'Ahmed',
      last_name: 'Benali',
      phone: '0555123456',
      email: 'ahmed@example.com',
      max_attendees: 4,
    })
    expect(rows[1]).toMatchObject({ phone: null, max_attendees: 2 })
    // Leading zeros survive CSV parsing (numeric coercion is disabled).
    expect(rows[0].phone).toMatch(/^0\d{9}$/)
  })

  it('collects row-level errors instead of throwing', async () => {
    const rows = await parseCsv(CSV)
    expect(rows[2].errors).toContain('invalid email format')
    expect(rows[2].email).toBeNull()
    expect(rows[2].max_attendees).toBe(9) // valid range
    expect(rows[3].errors).toContain('first_name is required')
  })

  it('rejects unsupported extensions and malformed workbooks', async () => {
    await expect(parseCsv(CSV, 'guests.xls')).rejects.toMatchObject({ statusCode: 400 })
    await expect(
      parseGuestWorkbook(Buffer.from('not a workbook'), 'guests.xlsx'),
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('rejects files missing the required columns', async () => {
    await expect(parseCsv('name,phone\nA,1')).rejects.toMatchObject({ statusCode: 400 })
  })
})

describe('markDuplicates', () => {
  const rows: ParsedGuestRow[] = [
    { rowNumber: 2, first_name: 'Ahmed', last_name: 'Benali', phone: '0555123456', email: 'ahmed@example.com', max_attendees: 4, errors: [], duplicate: false },
    { rowNumber: 3, first_name: 'Sara', last_name: 'Kaci', phone: null, email: 'sara@example.com', max_attendees: 2, errors: [], duplicate: false },
    { rowNumber: 4, first_name: 'Ahmed', last_name: 'Benali', phone: null, email: 'ahmed@example.com', max_attendees: 1, errors: [], duplicate: false },
    { rowNumber: 5, first_name: 'Nour', last_name: 'Ziani', phone: null, email: null, max_attendees: 2, errors: [], duplicate: false },
  ]

  it('marks in-file duplicates by email key', () => {
    const count = markDuplicates(rows, [])
    expect(count).toBe(1)
    expect(rows[2].duplicate).toBe(true)
  })

  it('marks in-file duplicates by first+last+phone when no email', () => {
    const fresh: ParsedGuestRow[] = [
      { rowNumber: 2, first_name: 'Leila', last_name: 'Haddad', phone: '0666 77 88 99', email: null, max_attendees: 2, errors: [], duplicate: false },
      { rowNumber: 3, first_name: 'leila', last_name: 'haddad', phone: '0666778899', email: null, max_attendees: 1, errors: [], duplicate: false },
    ]
    expect(markDuplicates(fresh, [])).toBe(1)
    expect(fresh[1].duplicate).toBe(true)
  })

  it('does not match an email-keyed row against an emailless same-name row', () => {
    const fresh: ParsedGuestRow[] = [
      { rowNumber: 2, first_name: 'Ahmed', last_name: 'Benali', phone: '0555123456', email: 'ahmed@example.com', max_attendees: 2, errors: [], duplicate: false },
      { rowNumber: 3, first_name: 'Ahmed', last_name: 'Benali', phone: '0555123456', email: null, max_attendees: 2, errors: [], duplicate: false },
    ]
    expect(markDuplicates(fresh, [])).toBe(0)
  })

  it('marks rows matching existing DB guests', () => {
    const fresh: ParsedGuestRow[] = rows.map((r) => ({ ...r, duplicate: false }))
    const count = markDuplicates(fresh, [
      { email: 'sara@example.com', first_name: 'Sara', last_name: 'Kaci', phone: null },
    ])
    // Sara matches the DB row AND Ahmed matches the earlier in-file row.
    expect(count).toBe(2)
    expect(fresh[1].duplicate).toBe(true)
    expect(fresh[2].duplicate).toBe(true)
  })

  it('ignores rows with no usable key', () => {
    const fresh: ParsedGuestRow[] = [rows[3]]
    expect(markDuplicates(fresh, [])).toBe(0)
  })
})
