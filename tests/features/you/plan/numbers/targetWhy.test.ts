import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG } from '@/config/settings/energy'
import type { TargetField } from '@/features/you/plan/numbers/targetFields'
import { targetWhy } from '@/features/you/plan/numbers/targetWhy'
import { translator } from '@/i18n'
import { ruledTargets } from '@/rules/energy/targets'
import { energyOf } from '../../../../plugins/builders/energy'
import { formatOf } from '../../../../plugins/builders/formats'

/** `why(field, more)`: what is said of a target of a man of 95 kg who trains twice a week, or as `more` says */
const it = base.extend(
  'why',
  () =>
    (field: TargetField, more: { value?: number | undefined; trainingDays?: number } = {}): string | null => {
      const man = { sex: 'male', age: 25, heightCm: 184, weightKg: 95, trainingDays: more.trainingDays ?? 2 } as const
      const { ruled, burn } = energyOf({ ruled: ruledTargets(2400, man, 'lose', DEFAULT_ENERGY_CONFIG) })
      const { value } = { value: ruled.targets[field], ...more }
      return targetWhy(field, value, { reasons: ruled.reasons, burn }, { t: translator('en'), fmt: formatOf() })
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('targetWhy, where a target comes from', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the rate, what it counts, and the training', ({ why }) => {
    expect(why('protein')).toBe('2.6 g/kg of lean mass (70 kg), because you train')
    expect(why('protein', { trainingDays: 1 })).toBe('2 g/kg of lean mass (70 kg)')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the figures of the others', ({ why }) => {
    expect(why('fat')).toBe('0.8 g/kg (87 kg)')
    expect(why('carbohydrate')).toBe('The calories that are left')
    expect(why('fibre')).toBe('14 g per 1,000 kcal')
    expect(why('saturatedFat')).toBe('At most 10 % of your calories')
    expect(why('water')).toBe('30 ml/kg (87 kg), plus 100 ml for training')
    expect(why('sodium')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing of a number that nobody can work out', ({ why }) => {
    expect(why('protein', { value: undefined })).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the calories apart', ({ why }) => {
    expect(why('energy', { value: 1900 })).toBe('2,150 kcal to hold your weight, minus 250')
  })
})
