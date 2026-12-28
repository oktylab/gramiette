import { describe, expect, it } from 'vitest'
import { readCiqual } from '@/clients/foodTables/ciqual'
import type { NormalizedFood } from '@/domain/food'

const APPLE = { code: '1', fr: 'Pomme, crue', en: 'Apple, raw', group: 'breakfast cereals', icon: 'apple' }

function food(values: Record<string, string>): NormalizedFood {
  const read = readCiqual({ ...APPLE, values: { '328': '50', ...values } })
  if (!read) throw new Error('no food')
  return read
}

describe('the French food table', () => {
  it('"traces" is a marked 0, "< 0.5" is unknown and marked, a gap is unknown', () => {
    const { nutrients, nutrientFlags } = food({ '40000': 'traces', '32000': '< 0.5', '10110': '0' })
    expect(nutrients).toEqual({ energy: 50, fat: 0, sodium: 0 })
    expect(nutrientFlags).toEqual({ fat: 'trace', sugars: 'below_limit' })
  })

  it('keeps the units of the app: EPA and DHA in mg', () => {
    expect(food({ '42053': '0.4', '41833': '0.4' }).nutrients).toMatchObject({ omega3_epa: 400, omega3_ala: 0.4 })
  })

  it('takes the second component when the first says nothing exact', () => {
    expect(food({ '56702': '< 10', '56700': '7' }).nutrients.vitamin_b9).toBe(7)
    expect(food({ '56702': '12', '56700': '7' }).nutrients.vitamin_b9).toBe(12)
  })

  it('has both names, its licence and the date of the version', () => {
    const { names, license, attribution } = food({})
    expect(names).toEqual({ fr: 'Pomme, crue', en: 'Apple, raw' })
    expect(license).toBe('etalab-2.0')
    expect(attribution).toMatch(/Anses.*2025-11-03/)
  })

  it('leaves out foods without energy', () => {
    expect(readCiqual({ ...APPLE, values: { '25000': '3' } })).toBeNull()
  })
})
