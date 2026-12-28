import { describe, expect, it } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import { DEFAULT_ENERGY_CONFIG } from '@/config/settings/energy'
import type { TargetField } from '@/features/you/targets/targetFields'
import { targetWhy } from '@/features/you/targets/targetWhy'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { ruledTargets } from '@/rules/energy/targets'
import { energyOf } from '../../../builders/energy'

const words = {
  t: translator('en'),
  fmt: makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' }),
}
const MAN = { sex: 'male', age: 25, heightCm: 184, weightKg: 95 } as const

function energyFor(trainingDays: number): ReadyEnergy {
  return energyOf({ ruled: ruledTargets(2400, { ...MAN, trainingDays }, 'lose', DEFAULT_ENERGY_CONFIG) })
}
const energy = energyFor(2)
const why = (field: TargetField, value = energy.ruled.targets[field]): string | null =>
  targetWhy(field, value, energy, words)

describe('where a target comes from', () => {
  it('says the rate, what it counts, and the training', () => {
    expect(why('protein')).toBe('2.6 g/kg of lean mass (70 kg), because you train')
    const fewer = energyFor(1)
    expect(targetWhy('protein', fewer.ruled.targets.protein, fewer, words)).toBe('2 g/kg of lean mass (70 kg)')
  })

  it('says the figures of the others', () => {
    expect(why('fat')).toBe('0.8 g/kg (87 kg)')
    expect(why('carbohydrate')).toBe('The calories that are left')
    expect(why('fibre')).toBe('14 g per 1,000 kcal')
    expect(why('saturatedFat')).toBe('At most 10 % of your calories')
    expect(why('water')).toBe('30 ml/kg (87 kg), plus 100 ml for training')
    expect(why('sodium')).toBeNull()
  })

  it('says what the rules give where the number is another one', () => {
    expect(why('protein', 150)).toBe('The rules now give 180 g')
    expect(targetWhy('protein', undefined, energy, words)).toBeNull()
  })

  it('takes the calories apart', () => {
    const plan = { ...energy.advice.plan, kcal: 1903, target: 1900 }
    const losing = { ...energy, advice: { ...energy.advice, plan } }
    expect(targetWhy('energy', 1900, losing, words)).toBe('2,150 kcal to hold your weight, minus 250')
    expect(targetWhy('energy', 2100, losing, words)).toBe('The rules now give 1,900 kcal')
  })
})
