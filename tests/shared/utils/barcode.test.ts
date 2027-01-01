import { describe, expect, it } from 'vitest'
import { expandUpcE, productCode } from '@/shared/utils/barcode'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the digits under a barcode', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are a short code of America in full', () => {
    const codes = [
      ['06543217', '065100004327', 'a maker that ends in 100'],
      ['01278907', '012000007897', 'a maker that ends in 000'],
      ['07254533', '072500000453', 'a maker that ends in 00'],
      ['02345846', '023450000086', 'a maker that ends in 0'],
      ['05123674', '051236000074', 'a product from 5 to 9'],
      ['12007716', '120100000776', 'number system 1'],
      ['06543218', null, 'its check digit is wrong'],
      ['26543217', null, 'only number systems 0 and 1 have a short form'],
      ['6543217', null, 'a digit is missing'],
    ] as const
    for (const [short, full, what] of codes) expect.soft(expandUpcE(short), what).toBe(full)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are one product however many zeros stand before them, and nothing when they cannot be one', () => {
    expect(productCode('3017620422003')).toEqual({ main: '3017620422003', keys: ['3017620422003'] })
    expect(productCode(' 3 017620-422003 ')?.main, 'as it is printed').toBe('3017620422003')
    const america = { main: '0072500000453', keys: ['0072500000453', '072500000453'] }
    for (const digits of ['072500000453', '0072500000453', '00072500000453'])
      expect.soft(productCode(digits), digits).toEqual(america)
    const wrong = {
      nothing: '',
      words: 'oat milk',
      'a wrong check digit': '3017620422004',
      'ten digits': '3017620422',
      'fifteen digits': '301762042200300',
      'a digit that is not one of ours': '30176204２2003',
      'a case of many packs': '13017620422000',
    }
    for (const [what, digits] of Object.entries(wrong)) expect.soft(productCode(digits), what).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may be two codes when there are eight, unless the camera says which', () => {
    expect(productCode('76102004')).toEqual({ main: '76102004', keys: ['76102004'] })
    expect(productCode('06543217')?.keys, 'only a short one').toEqual(['0065100004327', '065100004327', '06543217'])
    expect(productCode('00127653')?.keys, 'both').toEqual(['00127653', '0001276000053'])
    expect(productCode('00127653', 'ean_8')?.keys).toEqual(['00127653'])
    expect(productCode('00127653', 'upc_e')?.main).toBe('0001276000053')
    expect(productCode('06543217', 'ean_8')).toBeNull()
    expect(productCode('76102004', 'upc_e')).toBeNull()
  })
})
