import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import { assert, describe, expect } from 'vitest'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { goals, type OwnPace } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { addDays, daysBetween } from '@/shared/utils/days'
import { resultOf } from '@/frontend/features/setup/utils/setupResult'
import { paceTowards } from '@/frontend/utils/energy/energyOwnPace'
import { ate, person, weighed } from '../../../../plugins/builders/pastWeeks'
import { NEW_USER } from '../../../../plugins/builders/setupDrafts'
import { TODAY } from '../../../../plugins/clock'
import { it as base } from '../../../../plugins/it/ownPace'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'followed',
  ({ app, him, draft, state }) =>
    async (own: OwnPace): Promise<{ now: ReadyEnergy; due: string }> => {
      const id = await person(him)
      const start = addDays(TODAY, -28)
      const result = resultOf(draft(own), NEW_USER, TODAY)
      assert(result, 'no result')
      const { targets: first, forecast } = result
      const reachOn = own.reachOn && addDays(own.reachOn, -28)
      await app.ask(goals.add, {
        query: { date: start },
        body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 80, startedOn: start, ...own, reachOn },
      })
      await app.ask(targets.save, { params: { date: start }, body: { targets: first } })
      const kg = forecast.days.slice(0, 29).map((day, at) => day.kg - Math.min(1, at / 7))
      await Promise.all(kg.map((value, at) => weighed(id, addDays(start, at), value)))
      await ate(id, start, Array<number>(28).fill(first.energy))
      return { now: await state(), due: addDays(start, forecast.daysToGoal ?? NaN) }
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('resultOf, a pace that was followed for four weeks', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['1 kg a week', { ...NO_OWN_PACE, kgPerWeek: -1 }],
    ['in 12 weeks', paceTowards(addDays(TODAY, 84), -15, TODAY)],
    ['1600 kcal', { ...NO_OWN_PACE, kcalPerDay: 1600 }],
  ] as const)('%s, followed for four weeks, still arrives on the day that was shown', async ([, own], { followed }) => {
    const { now, due } = await followed(own)
    expect(['onTrack', 'eatLess']).toContain(now.advice.verdict)
    expect(now.advice.notes).not.toContain('least')
    expect(Math.abs(daysBetween(due, now.forecast.date ?? TODAY))).toBeLessThan(8)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays the calories that were chosen', async ({ followed }) => {
    expect((await followed({ ...NO_OWN_PACE, kcalPerDay: 1600 })).now.advice).toMatchObject({
      verdict: 'onTrack',
      energy: 1600,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays the kg a week that were chosen', async ({ followed }) => {
    expect((await followed({ ...NO_OWN_PACE, kgPerWeek: -1 })).now.advice.plan.kgPerWeek).toBeCloseTo(-1, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is, towards a day, what is left over the 8 weeks that are left', async ({ followed }) => {
    const { advice, body } = (await followed(paceTowards(addDays(TODAY, 84), -15, TODAY))).now
    expect(advice.plan.kgPerWeek).toBeCloseTo((80 - body.trendKg) / 8, 1)
  })
})
