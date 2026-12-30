import { isSumText, readSum } from '@/rules/sum'

// three decimals are kept
const PARTS = 1000

export type Typed = { isNumber: false } | { isNumber: true; value: number | null }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Both "1.5" and "1,5" are numbers, and an empty field is one that is not known yet. Some fields take sums too.
export function typedNumber(text: string, takesSums = false): Typed {
  if (takesSums) return isSumText(text) ? { isNumber: true, value: readSum(text) } : { isNumber: false }
  const digits = text.replace(',', '.')
  if (!/^\d*\.?\d*$/.test(digits)) return { isNumber: false }
  return { isNumber: true, value: digits === '' || digits === '.' ? null : Number(digits) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With three decimals at most, after the sign that the language of the person puts before them.
export function writtenNumber(value: number | null, point: string): string {
  if (value === null || Number.isNaN(value)) return ''
  return String(Math.round(value * PARTS) / PARTS).replace('.', point)
}
