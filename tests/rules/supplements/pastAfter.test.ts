import { describe, expect, it } from 'vitest'
import type { SupplementPlan } from '@/domain/supplements'
import { pastAfter } from '@/rules/supplements/pastAfter'
import { planOn, type PlanWithPast } from '@/rules/supplements/planOn'

const at = (...times: string[]): SupplementPlan => ({ active: true, schedule: { times, days: [], servings: 1 } })
const MORNING = at('08:00')
const NOON = at('12:00')
const EVENING = at('20:00')
const PAUSED = { ...MORNING, active: false }

// The plan after these changes, each on its day.
function changed(first: SupplementPlan, ...changes: [today: string, next: SupplementPlan][]): PlanWithPast {
  let now: PlanWithPast = { ...first, past: [] }
  for (const [today, next] of changes) now = { ...next, past: pastAfter(now, next, { since: '2026-10-01', today }) }
  return now
}

describe('the plans before this one', () => {
  it('a change leaves the days before it as they were', () => {
    const plan = changed(MORNING, ['2026-10-05', PAUSED], ['2026-10-09', EVENING])
    expect(plan.past).toEqual([
      { until: '2026-10-04', ...MORNING },
      { until: '2026-10-08', ...PAUSED },
    ])
    const days = ['2026-10-01', '2026-10-04', '2026-10-05', '2026-10-08', '2026-10-09', '2026-12-01']
    expect(days.map((day) => planOn(plan, day))).toMatchObject([MORNING, MORNING, PAUSED, PAUSED, EVENING, EVENING])
  })

  it('two changes on one day leave one', () => {
    const { past } = changed(MORNING, ['2026-10-05', NOON], ['2026-10-05', EVENING])
    expect(past).toEqual([{ until: '2026-10-04', ...MORNING }])
  })

  it('a change taken back leaves none, and one of an earlier day stays', () => {
    expect(changed(MORNING, ['2026-10-05', PAUSED], ['2026-10-05', MORNING]).past).toEqual([])
    const { past } = changed(MORNING, ['2026-10-05', NOON], ['2026-10-09', EVENING], ['2026-10-09', NOON])
    expect(past).toEqual([{ until: '2026-10-04', ...MORNING }])
  })

  it('the same plan again leaves none, whatever the order of its fields', () => {
    const { past } = changed(MORNING, [
      '2026-10-05',
      { schedule: { servings: 1, days: [], times: ['08:00'] }, active: true },
    ])
    expect(past).toEqual([])
  })

  it('a change on the day it joined leaves none', () => {
    expect(changed(MORNING, ['2026-10-01', EVENING]).past).toEqual([])
  })

  it('a phone that travelled west a day back changes the plan from its today on', () => {
    const plan = changed(MORNING, ['2026-10-05', NOON], ['2026-10-04', EVENING])
    expect(['2026-10-03', '2026-10-04'].map((day) => planOn(plan, day))).toMatchObject([MORNING, EVENING])
  })
})
