import { describe, expect, it } from 'vitest'
import { personOf, type PersonFacts } from '@/rules/energy/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('personOf, the person the sums are made for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('trains as often as they said, and not at all while they said nothing', () => {
    const facts: PersonFacts = {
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
    const trainings = (trainingDays: number | null): number | undefined =>
      personOf({ ...facts, trainingDays }, 80, '2026-12-28').person?.trainingDays
    expect([trainings(2), trainings(null)]).toEqual([2, 0])
  })
})
