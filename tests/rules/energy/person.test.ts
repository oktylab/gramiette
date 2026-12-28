import { describe, expect, it } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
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
  settings: APP_SETTINGS.defaults,
}

describe('the person the sums are made for', () => {
  it('trains on the fixed weekdays while these are switched on', () => {
    const dayTargets = { enabled: true, source: 'weekdays', weekdays: [1, 2, 4, 6], extraKcal: 200 } as const
    const trainings = (facts: PersonFacts): number | undefined => personOf(facts, 80, '2026-12-28').person?.trainingDays
    expect(trainings(FACTS)).toBe(2)
    expect(
      trainings({ ...FACTS, settings: { dayTargets: { ...dayTargets, weekdays: [...dayTargets.weekdays] } } }),
    ).toBe(4)
  })

  it('is nobody without a weight', () => {
    expect(personOf(FACTS, null, '2026-12-28')).toEqual({ person: null, missing: ['weight'] })
  })
})
