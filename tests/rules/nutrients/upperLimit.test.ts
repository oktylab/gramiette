import { describe, expect, it } from 'vitest'
import type { NutrientCode } from '@/domain/nutrients'
import type { DoseAmount } from '@/rules/nutrients/amounts'
import { ownReference, type Standard } from '@/rules/nutrients/ownReference'
import { supplementsADay, type UpperLimit, upperLimits } from '@/rules/nutrients/upperLimit'

const MAN: Standard = { person: { sex: 'male', age: 30 }, system: 'efsa', chosen: {} }

const dose = (code: NutrientCode, form: string | null, stated: number, date = '2026-10-31'): DoseAmount => ({
  date,
  name: 'Tablet',
  value: stated,
  stated,
  label: [{ name: 'Tablet', form, unit: 'mg', nutrientCode: code, elementalAmount: stated }],
})

function limitsOf(code: NutrientCode, doses: DoseAmount[], standard = MAN): UpperLimit[] {
  const own = ownReference(code, standard)
  if (!own) throw new Error(`no reference for ${code}`)
  return upperLimits(code, own, standard, doses)
}

function limitOf(code: NutrientCode, doses: DoseAmount[], standard = MAN): UpperLimit {
  const [limit, second] = limitsOf(code, doses, standard)
  if (!limit || second) throw new Error(`${code} has not one limit`)
  return limit
}

describe('what a dose is held against', () => {
  it('niacin: each form on a label against its own limit', () => {
    const gentle = dose('vitamin_b3', 'nicotinamide', 50)
    const harsh = dose('vitamin_b3', 'nicotinic acid', 20)
    expect(limitOf('vitamin_b3', [gentle]).perDay).toBe(900)
    const both = limitsOf('vitamin_b3', [gentle, harsh])
    expect(both.map(({ perDay }) => perDay)).toEqual([900, 10])
    expect(both.map(({ counted }) => [gentle, harsh].map(counted))).toEqual([
      [50, 0],
      [0, 20],
    ])
  })

  it('niacin: no limit when the label does not say, nor without any dose', () => {
    expect(limitOf('vitamin_b3', [dose('vitamin_b3', null, 50)]).perDay).toBeNull()
    expect(limitOf('vitamin_b3', []).perDay).toBeNull()
  })

  it('niacin in the American table: one limit for every form', () => {
    const doses = [dose('vitamin_b3', 'nicotinic acid', 20)]
    expect(limitOf('vitamin_b3', doses, { ...MAN, system: 'dri' }).perDay).toBe(35)
  })

  it('vitamin A: retinol counts, beta-carotene does not', () => {
    const { counted } = limitOf('vitamin_a', [])
    expect(counted(dose('vitamin_a', 'retinyl palmitate', 800))).toBe(800)
    expect(counted(dose('vitamin_a', 'beta-carotene', 800))).toBe(0)
  })
})

describe('what supplements bring a day', () => {
  const zinc = limitOf('zinc', [])
  const on = (date: string): DoseAmount => dose('zinc', null, 15, date)

  it('counts from the first dose on, not over days before it', () => {
    // 30 mg over the four days from the 28th to the 31st
    expect(supplementsADay(zinc, [on('2026-10-28'), on('2026-10-30')], '2026-10-31')).toBe(7.5)
  })

  it('looks at the last 28 days only', () => {
    expect(supplementsADay(zinc, [on('2026-10-03')], '2026-10-31')).toBe(0)
    expect(supplementsADay(zinc, [on('2026-10-04')], '2026-10-31')).toBe(15 / 28)
  })
})

describe('the reference of a person', () => {
  it('is the number they chose, and the average requirement never lies above it', () => {
    const own = ownReference('iron', { ...MAN, chosen: { iron: 5 } })
    expect(own).toMatchObject({ own: true, table: { value: 11, ar: 6 }, reference: { value: 5, ar: 5 } })
  })

  it('is the table without one, and nothing where no table has it', () => {
    expect(ownReference('iron', MAN)).toMatchObject({ own: false, reference: { value: 11, ar: 6 } })
    expect(ownReference('creatine', MAN)).toBeNull()
  })
})
