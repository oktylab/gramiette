import { describe, expect, it } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import { DEFAULT_ENERGY_CONFIG } from '@/config/settings/energy'
import type { TargetField } from '@/features/you/plan/targetFields'
import { targetWhy } from '@/features/you/plan/targetWhy'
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
const from = ({ ruled, burn }: ReadyEnergy): Parameters<typeof targetWhy>[2] => ({ reasons: ruled.reasons, burn })
const energy = energyFor(2)
const why = (field: TargetField, value = energy.ruled.targets[field]): string | null =>
  targetWhy(field, value, from(energy), words)

describe('where a target comes from', () => {
  it('says the rate, what it counts, and the training', () => {
    expect(why('protein')).toBe('2.6 g/kg of lean mass (70 kg), because you train')
    const fewer = energyFor(1)
    expect(targetWhy('protein', fewer.ruled.targets.protein, from(fewer), words)).toBe('2 g/kg of lean mass (70 kg)')
  })

  it('says the figures of the others', () => {
    expect(why('fat')).toBe('0.8 g/kg (87 kg)')
    expect(why('carbohydrate')).toBe('The calories that are left')
    expect(why('fibre')).toBe('14 g per 1,000 kcal')
    expect(why('saturatedFat')).toBe('At most 10 % of your calories')
    expect(why('water')).toBe('30 ml/kg (87 kg), plus 100 ml for training')
    expect(why('sodium')).toBeNull()
  })

  it('says nothing of a number that nobody can work out', () => {
    expect(targetWhy('protein', undefined, from(energy), words)).toBeNull()
  })

  it('takes the calories apart', () => {
    expect(why('energy', 1900)).toBe('2,150 kcal to hold your weight, minus 250')
  })
})
