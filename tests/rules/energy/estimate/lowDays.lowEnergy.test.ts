import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import type { Person } from '@/rules/energy/burn/person'
import { eatsTooLittle } from '@/rules/energy/estimate/lowDays'
import { MAN } from '../../../plugins/builders/bodies'

const it = base
  .extend('lean', (): Person => ({ ...MAN, weightKg: 70, trainingDays: 3, measured: { bodyFatPct: 10 } }))
  .extend(
    'eats',
    () =>
      (person: Person, kcal: number, days = 12): boolean =>
        eatsTooLittle(person, { kcal, days }, C),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('eatsTooLittle, too little left after training', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('men under 25 kcal per kg lean', ({ lean, eats }) => {
    expect(eats(lean, 1670)).toBe(true)
    expect(eats(lean, 1690)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('women under 30, and "other" as they chose', ({ lean, eats }) => {
    const body: Person = { ...lean, measured: { bodyFatPct: 22 } }
    expect(eats({ ...body, sex: 'female' }, 1730)).toBe(true)
    expect(eats({ ...body, sex: 'female' }, 1750)).toBe(false)
    expect(eats({ ...body, sex: 'other', calcAs: 'female' }, 1730)).toBe(true)
    expect(eats({ ...body, sex: 'other', calcAs: 'male' }, 1000)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('only with ten logged days, and never for someone with fat to spare', ({ lean, eats }) => {
    expect(eats(lean, 1200, 9)).toBe(false)
    expect(eatsTooLittle(lean, null, C)).toBe(false)
    expect(eats({ ...lean, measured: { bodyFatPct: 20 } }, 1200)).toBe(false)
  })
})
