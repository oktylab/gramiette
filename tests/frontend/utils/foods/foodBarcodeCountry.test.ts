import { describe, expect, it } from 'vitest'
import { barcodeCountry, countryOf } from '@/frontend/utils/foods/foodBarcodeCountry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the country a product is shown with', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['3017620422003', 'FR'],
    ['5449000000996', 'BE'],
    ['6130093069173', 'DZ'],
    ['0190000000000', 'US'],
    ['1390000000000', 'US'],
    ['40000000', 'DE'],
    ['2000000000000', null],
    ['9780000000000', null],
    ['301', null],
  ] as const)('GS1 gave the number %s out in %s', ([code, country]) => {
    expect(barcodeCountry(code)).toBe(country)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a product sold in several countries shows the own one, then the one its number is from, and else none', () => {
    const barcode = '3017620422003'
    expect(countryOf({ countries: ['DE', 'DZ', 'FR'], barcode }, 'DZ')).toBe('DZ')
    expect(countryOf({ countries: ['DZ'], barcode }, 'US'), 'the only one there is').toBe('DZ')
    expect(countryOf({ countries: ['DE', 'FR'], barcode }, 'US')).toBe('FR')
    expect(countryOf({ countries: ['DE', 'ES'], barcode }, null)).toBeNull()
    expect(countryOf({ countries: ['DE', 'ES'], barcode: null }, null)).toBeNull()
    expect(countryOf({ countries: [], barcode }, 'FR')).toBeNull()
  })
})
