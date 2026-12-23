import { guestInput, normalizePhone, type GuestInput } from './guestApi'

export type ParsedGuests = { guests: GuestInput[]; skippedBeforeUpload: number }

async function readRows(file: File): Promise<unknown[][]> {
  if (/\.csv$/i.test(file.name)) {
    const { default: Papa } = await import('papaparse')
    const result = Papa.parse<unknown[]>(await file.text(), { skipEmptyLines: 'greedy' })
    if (result.errors.some(({ type }) => type !== 'Delimiter')) throw new Error('The CSV could not be read. Check its formatting.')
    return result.data
  }
  if (/\.xlsx$/i.test(file.name)) {
    const { read, utils } = await import('xlsx')
    const book = read(await file.arrayBuffer(), { sheets: 0 })
    const worksheet = book.Sheets[book.SheetNames[0]]
    if (worksheet) return utils.sheet_to_json<unknown[]>(worksheet, { header: 1, blankrows: false, defval: '' })
    return []
  }
  throw new Error('Choose a CSV or .xlsx file.')
}

export async function parseGuestFile(file: File): Promise<ParsedGuests> {
  const [header, ...rows] = await readRows(file)
  const columns = header?.map((value) => String(value).trim().toLowerCase()) ?? []
  const name = columns.indexOf('name')
  const phone = columns.indexOf('phone')
  if (name < 0 || phone < 0 || columns.lastIndexOf('name') !== name || columns.lastIndexOf('phone') !== phone) {
    throw new Error('Use one name column and one phone column in the first row.')
  }

  const unique = new Map<string, GuestInput>()
  for (const row of rows) {
    const cell = row[phone]
    if (typeof cell !== 'string' && (typeof cell !== 'number' || !Number.isSafeInteger(cell))) continue
    const parsed = guestInput.safeParse({ name: row[name], phone: normalizePhone(String(cell)) })
    if (parsed.success && !unique.has(parsed.data.phone)) unique.set(parsed.data.phone, parsed.data)
  }
  const guests = [...unique.values()]
  if (new TextEncoder().encode(JSON.stringify({ guests })).length > 2 * 1024 * 1024) {
    throw new Error('The import exceeds the API payload limit. Split it into smaller files.')
  }
  return { guests, skippedBeforeUpload: rows.length - guests.length }
}
