export type Cell = string | number | boolean | null | undefined

// A spreadsheet runs a text that begins like this as a formula.
const LIKE_A_FORMULA = /^[=+\-@\t\r]/
// RFC 4180, and the semicolon that a spreadsheet in French or German takes for the comma.
const NEEDS_QUOTES = /[",;\r\n]/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toCsv(rows: Cell[][]): string {
  return rows.map((row) => `${row.map(csvCell).join(',')}\r\n`).join('')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Nothing for what is not known, which is another thing than 0.
export function csvCell(value: Cell): string {
  if (typeof value === 'number') return `${Math.round(value * 1000) / 1000}`
  const text = String(value ?? '')
  const harmless = LIKE_A_FORMULA.test(text) ? `'${text}` : text
  return NEEDS_QUOTES.test(harmless) ? `"${harmless.replaceAll('"', '""')}"` : harmless
}
