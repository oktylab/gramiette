import { describe, expect, it } from 'vitest'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { leastSign, leastText } from '@/page/format/leastText'

const format = (locale: 'en' | 'fr'): ReturnType<typeof makeFormat> =>
  makeFormat({ locale, energyUnit: 'kcal', unitSystem: 'metric' })

describe('the least a sum can be', () => {
  it('has a plus right behind its number, whatever the unit and the language', () => {
    expect(leastSign('195')).toBe('195+')
    expect(leastSign('~1,102 kcal')).toBe('~1,102+ kcal')
    expect(leastSign(format('fr').nutrient('protein', 4.1))).toMatch(/^4,1\+\sg$/)
    expect(leastSign(format('fr').energy(1102))).toMatch(/^1\s102\+\skcal$/)
  })

  it('is said in words only where something is missing', () => {
    const t = translator('en')
    expect(leastText('70 g', 'partial', t)).toBe('at least 70 g')
    expect(leastText('70 g', 'estimated', t)).toBe('70 g')
    expect(leastText('70 g', undefined, t)).toBe('70 g')
  })
})
