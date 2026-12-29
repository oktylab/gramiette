import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG, ENERGY } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { mathsWhy } from '@/features/you/maths/mathsWhy'
import { translator } from '@/i18n'
import { energyOf } from '../../../plugins/builders/energy'
import { formatOf } from '../../../plugins/builders/formats'

/** `known`: a reader of English, with the settings nobody changed, who trains three times a week */
const it = base.extend('known', () => ({
  t: translator('en'),
  fmt: formatOf(),
  values: DEFAULT_ENERGY_CONFIG,
  energy: energyOf(),
  trainings: 3,
}))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('mathsWhy, what a setting of the calculation does', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what is worked out now', ({ known }) => {
    expect(mathsWhy('resting', known)).toBe('1,400 kcal a day, by Mifflin St Jeor')
    const { burn } = known.energy
    const measured: ReadyEnergy = energyOf({
      burn: { ...burn, resting: { kcal: 1510, formula: 'measured', terms: [], plus: 0 } },
    })
    expect(mathsWhy('resting', { ...known, energy: measured })).toBe('1,510 kcal a day, the value you typed in')
    expect(mathsWhy('proteinBasis', known)).toBe('55 kg of your 70 kg count')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says that training makes the protein higher, and from when on', ({ known }) => {
    expect(mathsWhy('proteinPerKg', known)).toBe('Higher, because you train 3 times a week')
    expect(mathsWhy('proteinPerKg', { ...known, trainings: 1 })).toBe('Goes up from 2 trainings a week on')
    const own = { ...known.values, proteinPerKg: 2.2 }
    expect(mathsWhy('proteinPerKg', { ...known, values: own })).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a line for each of them, also before anything is known', ({ known }) => {
    const needsBody = ['resting', 'proteinBasis']
    const silent = ENERGY.keys.filter((id) => !mathsWhy(id, { ...known, energy: null }))
    expect(silent.filter((id) => !needsBody.includes(id))).toEqual([])
  })
})
