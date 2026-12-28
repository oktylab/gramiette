import { describe, expect, it } from 'vitest'
import { expandUpcE, productCode } from '@/domain/barcode'

const keysOf = (...args: Parameters<typeof productCode>): string[] | undefined => productCode(...args)?.keys

// One number for each way a UPC-A may lose its zeros, with the check digits worked out apart from the code.
describe('a UPC-E in full', () => {
  it.each([
    ['06543217', '065100004327', 'a maker that ends in 100'],
    ['01278907', '012000007897', 'a maker that ends in 000'],
    ['07254533', '072500000453', 'a maker that ends in 00'],
    ['02345846', '023450000086', 'a maker that ends in 0'],
    ['05123674', '051236000074', 'a product from 5 to 9'],
    ['12007716', '120100000776', 'number system 1'],
  ])('%s is %s: %s', (short, full) => {
    expect(expandUpcE(short)).toBe(full)
  })

  it.each([
    ['06543218', 'its check digit is wrong'],
    ['26543217', 'only number systems 0 and 1 have a short form'],
    ['6543217', 'a digit is missing'],
  ])('%s is none: %s', (digits) => {
    expect(expandUpcE(digits)).toBeNull()
  })
})

describe('the code of a product', () => {
  it('is an EAN-13 as it stands', () => {
    expect(productCode('3017620422003')).toEqual({ main: '3017620422003', keys: ['3017620422003'] })
  })

  it('is the same for a UPC-A in 12, 13 or 14 digits', () => {
    const code = { main: '0072500000453', keys: ['0072500000453', '072500000453'] }
    expect(productCode('072500000453')).toEqual(code)
    expect(productCode('0072500000453')).toEqual(code)
    expect(productCode('00072500000453')).toEqual(code)
  })

  it('may be typed with spaces and dashes, as it is printed', () => {
    expect(productCode(' 3 017620-422003 ')?.main).toBe('3017620422003')
  })

  it('is not that of one pack when it is on a case of them', () => {
    // the same item with a 1 before it and a check digit that is right
    expect(productCode('13017620422000')).toBeNull()
  })

  it.each([
    ['', 'nothing'],
    ['oat milk', 'words'],
    ['3017620422004', 'a wrong check digit'],
    ['3017620422', 'ten digits'],
    ['301762042200300', 'fifteen digits'],
    ['30176204２2003', 'a digit that is not one of ours'],
  ])('is not "%s": %s', (written) => {
    expect(productCode(written)).toBeNull()
  })
})

describe('eight digits', () => {
  // right as an EAN-8, and as the UPC-E of 001276000053
  const BOTH = '00127653'

  it('keep their length as an EAN-8', () => {
    expect(productCode('76102004')).toEqual({ main: '76102004', keys: ['76102004'] })
  })

  it('are a UPC-E when that is all they can be', () => {
    expect(keysOf('06543217')).toEqual(['0065100004327', '065100004327', '06543217'])
  })

  it('that can be both are found under either', () => {
    expect(keysOf(BOTH)).toEqual([BOTH, '0001276000053'])
  })

  it('that can be both are what the camera says', () => {
    expect(keysOf(BOTH, 'ean_8')).toEqual([BOTH])
    expect(productCode(BOTH, 'upc_e')?.main).toBe('0001276000053')
  })

  it('are nothing when the camera names a code they cannot be', () => {
    expect(productCode('06543217', 'ean_8')).toBeNull()
    expect(productCode('76102004', 'upc_e')).toBeNull()
  })
})
