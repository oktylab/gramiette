// The names a camera's reader gives the four codes on packs (Barcode Detection API).
export type BarcodeFormat = 'ean_13' | 'ean_8' | 'upc_a' | 'upc_e' | 'unknown'

export interface ProductCode {
  /** 13 digits, or the 8 of an EAN-8, whose numbers are a series of their own */
  main: string
  /** main first, then every other way the same product may have been written down */
  keys: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The code of a product, typed or scanned, once its check digit is right. GS1 General Specifications: a UPC-A is the
// EAN-13 with a 0 before it, and either one with more zeros before it is a GTIN-14. A GTIN-14 that starts with another
// digit is a case of several.
export function productCode(written: string, format?: BarcodeFormat): ProductCode | null {
  const digits = written.replace(/[\s-]/g, '')
  if (/^\d{8}$/.test(digits)) return eightDigits(digits, format)
  if (!/^\d{12,14}$/.test(digits) || !endsInCheckDigit(digits)) return null
  const gtin = digits.padStart(14, '0')
  return gtin.startsWith('0') ? { main: gtin.slice(1), keys: withUpcA(gtin.slice(1)) } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// An EAN-8 or a UPC-E. The digits alone do not always tell, so unless the reader did, both are looked for.
function eightDigits(digits: string, format?: BarcodeFormat): ProductCode | null {
  const upcA = format === 'ean_8' ? null : expandUpcE(digits)
  const long = upcA && `0${upcA}`
  if (format !== 'upc_e' && endsInCheckDigit(digits)) return { main: digits, keys: long ? [digits, long] : [digits] }
  return long ? { main: long, keys: [...withUpcA(long), digits] } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withUpcA(main: string): string[] {
  return main.startsWith('0') ? [main, main.slice(1)] : [main]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A UPC-E is a UPC-A without four or five of its zeros: number system, five digits, one that says where the zeros were,
// check digit. Up to 2 it belongs to the maker's number itself, 3 and 4 count the digits before the zeros, and from 5 on
// it is the number of the product.
export function expandUpcE(digits: string): string | null {
  const [, system, five = '', where = '', check] = /^([01])(\d{5})(\d)(\d)$/.exec(digits) ?? []
  if (!system) return null
  const before = [2, 2, 2, 3, 4][Number(where)] ?? 5
  const maker = five.slice(0, before) + (before === 2 ? where : '')
  const product = before === 5 ? where : five.slice(before)
  const upcA = system + maker + product.padStart(10 - maker.length, '0') + check
  return endsInCheckDigit(upcA) ? upcA : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With the check digit counted once and the digits before it three times and once in turn, the sum ends in 0.
function endsInCheckDigit(digits: string): boolean {
  const sum = Array.from(digits, Number).reduceRight(
    (total, digit, i) => total + ((digits.length - i) % 2 === 0 ? 3 * digit : digit),
    0,
  )
  return sum % 10 === 0
}
