import { burnDoubt, burnRange, firstGuess, restingEnergy } from '@/shared/calculations/energy/firstGuess'
import { describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { LifeStage } from '@/shared/enums/person'
import type { Person } from '@/shared/calculations/energy/person'
import { MAN, TRAINING_MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'guess',
  () =>
    (facts: Partial<Person>, of: Person = MAN): number =>
      firstGuess({ ...of, ...facts }, energyConfig()).kcal,
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the burn at rest', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['mifflin', MAN, 1780],
    ['mifflin', WOMAN, 1320],
    ['harris', MAN, 1865],
    ['harris', WOMAN, 1394],
    ['tenhaaf', MAN, 1989],
    ['tenhaaf', WOMAN, 1471],
    ['cunningham', { ...MAN, measured: { bodyFatPct: 15 } }, 1996],
    ['katch', { ...MAN, measured: { bodyFatPct: 15 } }, 1839],
  ] as const)('is worked out as %s published it', ([formula, body, kcal]) => {
    expect(restingEnergy(body, formula).kcal).toBe(kcal)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is measured, or by the formula that fits what is known', () => {
    expect(restingEnergy({ ...MAN, measuredRestingKcal: 1700 })).toMatchObject({ kcal: 1700, formula: 'measured' })
    expect(restingEnergy({ ...MAN, measured: { bodyFatPct: 15 } }).formula).toBe('katch')
    expect(restingEnergy({ ...MAN, trainingDays: 7 }).formula, 'not one with training in it').toBe('mifflin')
    const other = { ...MAN, sex: 'other' } as const
    expect(restingEnergy(other, 'mifflin').kcal, 'between a man and a woman').toBe(1697)
    expect(restingEnergy({ ...other, calcAs: 'female' }, 'mifflin').kcal).toBe(1614)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the burn of a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('grows with the kind of day and the trainings, unless a factor was set by hand', ({ guess }) => {
    const kinds = ['lying', 'sitting', 'mixed', 'active', 'heavy'] as const
    expect(kinds.map((everyday) => guess({ everyday }))).toEqual([2314, 2670, 2848, 3115, 3382])
    expect(guess({ trainingDays: 5 })).toBe(2848)
    const own = { ...MAN, everyday: 'heavy', trainingDays: 5, activityFactor: 1.35, recordedKcal: 150 } as const
    expect(firstGuess(own, energyConfig()), 'which has all of the day in it').toMatchObject({ kcal: 2403, pal: 1.35 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has recorded activities in the place of the trainings', () => {
    const guessWith = (recordedKcal: number): unknown => firstGuess({ ...TRAINING_MAN, recordedKcal }, energyConfig())
    expect(guessWith(150)).toMatchObject({ kcal: 3033, training: 150 })
    expect(guessWith(0)).toMatchObject({ kcal: 2883, training: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has what a child costs in it', ({ guess }) => {
    const more = (lifeStage: LifeStage): number => guess({ lifeStage }, WOMAN) - guess({}, WOMAN)
    const stages = ['pregnant1', 'pregnant2', 'pregnant3', 'lactating1', 'lactating2'] as const
    expect(stages.map(more)).toEqual([0, 340, 452, 400, 380])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is shown between two ends in steps of 50, no wider than a formula misses', () => {
    expect(burnDoubt({ sd: 546, guess: 2970 }, energyConfig()), '13 % of the guess').toBe(386)
    expect(burnDoubt({ sd: 245, guess: 2970 }, energyConfig()), 'once the diary knows better').toBe(245)
    expect(burnRange(2970, 386)).toEqual([2600, 3350])
    expect(burnRange(2400, 120)).toEqual([2300, 2500])
  })
})
