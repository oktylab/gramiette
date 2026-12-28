import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { MATHS } from '@/features/you/maths/mathsSettings'
import { mathsWhy } from '@/features/you/maths/mathsWhy'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { energyOf } from '../../../builders/energy'

const base = {
  t: translator('en'),
  fmt: makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' }),
  values: DEFAULT_ENERGY_CONFIG,
  energy: energyOf(),
  trainings: 3,
}

describe('what a setting of the calculation does', () => {
  it('says what is worked out now', () => {
    expect(mathsWhy('resting', base)).toBe('1,400 kcal a day, by Mifflin St Jeor')
    const { burn } = base.energy
    const measured: ReadyEnergy = energyOf({ burn: { ...burn, resting: { kcal: 1510, formula: 'measured' } } })
    expect(mathsWhy('resting', { ...base, energy: measured })).toBe('1,510 kcal a day, the value you typed in')
    expect(mathsWhy('maxDeficit', base)).toBe('650 kcal a day less than you burn')
    expect(mathsWhy('proteinBasis', base)).toBe('55 kg of your 70 kg count')
  })

  it('says that training makes the protein higher, and from when on', () => {
    expect(mathsWhy('proteinPerKg', base)).toBe('Higher, because you train 3 times a week')
    expect(mathsWhy('proteinPerKg', { ...base, trainings: 1 })).toBe('Goes up from 2 trainings a week on')
    const own = { ...base.values, proteinPerKg: 2.2 }
    expect(mathsWhy('proteinPerKg', { ...base, values: own })).toBeNull()
  })

  it('has a line for each of them, also before anything is known', () => {
    const needsBody = ['resting', 'maxDeficit', 'proteinBasis']
    const silent = Object.values(MATHS)
      .flat()
      .filter((id) => !mathsWhy(id, { ...base, energy: null }))
    expect(silent.filter((id) => !needsBody.includes(id))).toEqual([])
  })
})
