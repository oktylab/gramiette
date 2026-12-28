import { expect, it } from 'vitest'
import { barcodeCountry } from '@/domain/barcodeCountries'

it.each([
  ['3017620422003', 'FR'],
  ['5449000000996', 'BE'],
  ['6130093069173', 'DZ'],
  // both ends of the American numbers, and a pack too small for 13 digits
  ['0190000000000', 'US'],
  ['1390000000000', 'US'],
  ['40000000', 'DE'],
  // a shop's own number, a book, and what is no barcode
  ['2000000000000', null],
  ['9780000000000', null],
  ['301', null],
  ['', null],
])('the number %j was given out in %j', (code, country) => {
  expect(barcodeCountry(code)).toBe(country)
})
