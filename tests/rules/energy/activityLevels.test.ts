import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { activityLevels, ownFactor } from '@/rules/energy/activityLevels'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { MAN } from '../../builders/bodies'

// 950 + 1150 - 125 + 5 = 1980 kcal at rest
const HEAVIER: Person = { ...MAN, age: 25, heightCm: 184, weightKg: 95 }

describe('activity levels', () => {
  it('says for each level its factor and what it comes to', () => {
    expect(activityLevels({ ...HEAVIER, trainingDays: 4, activityFactor: 2 }, C)).toEqual([
      { everyday: 'lying', factor: 1.3, kcal: 2574 },
      { everyday: 'sitting', factor: 1.5, kcal: 2970 },
      { everyday: 'mixed', factor: 1.6, kcal: 3168 },
      { everyday: 'active', factor: 1.75, kcal: 3465 },
      { everyday: 'heavy', factor: 1.9, kcal: 3762 },
    ])
  })

  it('says what training adds, nothing on top of a factor set by hand', () => {
    expect(firstGuess(HEAVIER, C).training).toBe(0)
    // 1980 x 3 x 0.02 = 118.8
    expect(firstGuess({ ...HEAVIER, trainingDays: 3 }, C).training).toBe(119)
    expect(firstGuess({ ...HEAVIER, trainingDays: 3, activityFactor: 1.35 }, C).training).toBe(0)
  })

  it('takes a factor by hand in steps of 0.05, between 1.1 and 2.5', () => {
    expect([1.3, 1.34, 1.33, 1.32, 0.9, 1.07, 15].map(ownFactor)).toEqual([1.3, 1.35, 1.35, 1.3, 1.1, 1.1, 2.5])
  })
})
