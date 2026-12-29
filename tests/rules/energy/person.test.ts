import { describe, expect, it } from 'vitest'
import { personOf, type PersonFacts } from '@/rules/energy/person'

const FACTS: PersonFacts = {
  sex: 'male',
  calcAs: null,
  birthYear: 1996,
  heightCm: 180,
  lifeStage: 'none',
  everyday: 'sitting',
  trainingDays: 2,
  activityFactor: null,
  measuredRestingKcal: null,
}

describe('the person the sums are made for', () => {
  it('trains as often as they said, and not at all while they said nothing', () => {
    const trainings = (trainingDays: number | null): number | undefined =>
      personOf({ ...FACTS, trainingDays }, 80, '2026-12-28').person?.trainingDays
    expect([trainings(2), trainings(null)]).toEqual([2, 0])
  })

  it('trains as often as was recorded, once that is enough', () => {
    const recorded = { kcal: 150, walkedKcal: 60, trainingDays: 4, isEnough: true }
    const trains = (facts: Partial<PersonFacts>, isEnough = true): unknown => {
      const { person } = personOf({ ...FACTS, ...facts }, 80, '2026-12-28', { recorded: { ...recorded, isEnough } })
      return [person?.trainingDays, person?.recordedKcal]
    }
    expect(trains({})).toEqual([4, 150])
    // a day on the feet has its walks in it already
    expect(trains({ everyday: 'active' })).toEqual([4, 90])
    expect(trains({}, false)).toEqual([2, undefined])
  })

  it('is nobody without a weight', () => {
    expect(personOf(FACTS, null, '2026-12-28')).toEqual({ person: null, missing: ['weight'] })
  })
})
