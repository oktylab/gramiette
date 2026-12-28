import { describe, expect, it } from 'vitest'
import { countryOf } from '@/rules/foods/countryOf'

const FRENCH = '3017620422003'

describe('the country a product is shown with', () => {
  it("is the person's own where it is sold there", () => {
    expect(countryOf({ countries: ['DE', 'DZ', 'FR'], barcode: FRENCH }, 'DZ')).toBe('DZ')
  })

  it('is the only one it is sold in, whatever its barcode says', () => {
    expect(countryOf({ countries: ['DZ'], barcode: FRENCH }, null)).toBe('DZ')
    expect(countryOf({ countries: ['DZ'], barcode: FRENCH }, 'US')).toBe('DZ')
  })

  it('is of several the one its barcode is from', () => {
    expect(countryOf({ countries: ['DE', 'FR'], barcode: FRENCH }, null)).toBe('FR')
  })

  it('is none when nobody can tell', () => {
    expect(countryOf({ countries: ['DE', 'ES'], barcode: FRENCH }, null)).toBeNull()
    expect(countryOf({ countries: ['DE', 'ES'], barcode: null }, null)).toBeNull()
    expect(countryOf({ countries: [], barcode: FRENCH }, 'FR')).toBeNull()
  })
})
