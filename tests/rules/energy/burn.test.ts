import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { firstGuess, kcalPerKg, type Person, restingEnergy } from '@/rules/energy/burn'
import { MAN, WOMAN } from '../../builders/bodies'

// worked out by hand from the equations of the papers
describe('resting energy', () => {
  it('Mifflin-St Jeor', () => {
    expect(restingEnergy(MAN, 'mifflin').kcal).toBe(1780) // 800 + 1125 - 150 + 5
    expect(restingEnergy(WOMAN, 'mifflin').kcal).toBe(1320) // 600 + 1031.25 - 150 - 161
  })
  it('Harris-Benedict 1918', () => expect(restingEnergy(MAN, 'harris').kcal).toBe(1865)) // 66.473 + 1100.128 + 900.594 - 202.65
  it('ten Haaf 2014', () => {
    expect(restingEnergy(MAN, 'tenhaaf').kcal).toBe(1989) // 954.88 + 1057.91 - 243.87 + 191.03 + 29.28
    expect(restingEnergy(WOMAN, 'tenhaaf').kcal).toBe(1471) // 716.16 + 969.75 - 243.87 + 29.28
  })
  it('from lean mass', () => {
    const b = { ...MAN, measured: { bodyFatPct: 15 } } // 68 kg lean
    expect(restingEnergy(b, 'cunningham').kcal).toBe(1996)
    expect(restingEnergy(b, 'katch').kcal).toBe(1839)
  })
  it('picks by what is known; a lab value wins', () => {
    expect(restingEnergy(MAN).formula).toBe('mifflin')
    // training is in the activity level already: an equation for athletes on top would count it twice
    for (const trainingDays of [2, 3, 7]) expect(restingEnergy({ ...MAN, trainingDays }).formula).toBe('mifflin')
  })
  it('"other" is the average of both, or the one picked', () => {
    const other = { ...MAN, sex: 'other' as const }
    expect(restingEnergy(other, 'mifflin').kcal).toBe(1697)
    expect(restingEnergy({ ...other, calcAs: 'female' as const }, 'mifflin').kcal).toBe(1614)
  })
})

describe('daily burn, first guess', () => {
  it('resting × activity', () => {
    expect(firstGuess(MAN, C).kcal).toBe(2670) // 1780 × 1.5
    expect(firstGuess({ ...MAN, everyday: 'mixed' }, C).kcal).toBe(2848) // × 1.6
    expect(firstGuess({ ...MAN, everyday: 'active' }, C).kcal).toBe(3115) // × 1.75
    expect(firstGuess({ ...MAN, everyday: 'heavy' }, C).kcal).toBe(3382) // × 1.9
    expect(firstGuess({ ...MAN, trainingDays: 5 }, { ...C, resting: 'mifflin' }).kcal).toBe(2848) // × (1.5 + 5 × 0.02)
  })
  it('mostly in bed, and a factor set by hand that goes before level and training', () => {
    expect(firstGuess({ ...MAN, everyday: 'lying' }, C).kcal).toBe(2314) // 1780 × 1.3
    const own = { ...MAN, everyday: 'heavy' as const, trainingDays: 5, activityFactor: 1.35 }
    expect(firstGuess(own, C)).toMatchObject({ kcal: 2403, pal: 1.35 }) // 1780 × 1.35
  })
  it('adds what pregnancy and breastfeeding cost', () => {
    const more = (lifeStage: Person['lifeStage']): number =>
      firstGuess({ ...WOMAN, lifeStage }, C).kcal - firstGuess(WOMAN, C).kcal
    expect((['pregnant1', 'pregnant2', 'pregnant3', 'lactating1', 'lactating2'] as const).map(more)).toEqual([
      0, 340, 452, 400, 380,
    ])
  })
})

describe('energy in a kg', () => {
  it('lean people lose more lean, which holds less', () => {
    expect(Math.round(kcalPerKg(20, false, C))).toBe(6832)
    expect(kcalPerKg(8, false, C)).toBeLessThan(kcalPerKg(30, false, C))
    expect(kcalPerKg(20, true, C) - kcalPerKg(20, false, C)).toBe(200)
  })
})
