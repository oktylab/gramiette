import { describe, expect, it as base } from 'vitest'
import { personOf, type PersonFacts } from '@/rules/energy/person'
import { TODAY } from '../../plugins/clock'

/** `facts`: what a man of 80 kg who sits all day and trains twice a week says */
const it = base.extend('facts', (): PersonFacts => ({
  sex: 'male',
  calcAs: null,
  birthYear: 1996,
  heightCm: 180,
  lifeStage: 'none',
  everyday: 'sitting',
  trainingDays: 2,
  activityFactor: null,
  measuredRestingKcal: null,
}))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('personOf, the person the sums are made for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('trains as often as they said, and not at all while they said nothing', ({ facts }) => {
    const trainings = (trainingDays: number | null): number | undefined =>
      personOf({ ...facts, trainingDays }, 80, TODAY).person?.trainingDays
    expect([trainings(2), trainings(null)]).toEqual([2, 0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['trains as often as was recorded, once that is enough', 'sitting', true, 4, 150],
    ['has the walks of a day on the feet in that day already', 'active', true, 4, 90],
    ['trains as often as they said while it is not enough', 'sitting', false, 2, undefined],
  ] as const)('%s', ([, everyday, isEnough, trainingDays, kcal], { facts }) => {
    const recorded = { kcal: 150, walkedKcal: 60, trainingDays: 4, isEnough }
    const { person } = personOf({ ...facts, everyday }, 80, TODAY, { recorded })
    expect([person?.trainingDays, person?.recordedKcal]).toEqual([trainingDays, kcal])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nobody without a weight, and names all that is missing', ({ facts }) => {
    expect(personOf(facts, null, TODAY)).toEqual({ person: null, missing: ['weight'] })
    expect(personOf({ ...facts, sex: null, heightCm: null }, 80, TODAY).missing).toEqual(['sex', 'heightCm'])
  })
})
