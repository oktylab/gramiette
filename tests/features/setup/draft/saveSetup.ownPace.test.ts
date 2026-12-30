import { assert, describe, expect } from 'vitest'
import { energyConfig } from '@/config/settings/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { addDays, daysBetween } from '@/domain/days'
import { NO_OWN_PACE } from '@/domain/goals'
import { kgToLb, lbToKg } from '@/domain/units'
import type { Draft } from '@/features/setup/draft/draft'
import { goalOf, resultOf, wayOf, withPace } from '@/features/setup/draft/resultOf'
import { saveSetup } from '@/features/setup/draft/saveSetup'
import { savedGoal } from '@/features/you/plan/goalDraft'
import { planGoal } from '@/features/you/plan/goalPlan'
import { goalWith, paceTowards } from '@/rules/energy/plan/ownPace'
import { targetBody } from '@/rules/energy/targets/corrections'
import { person, weighed } from '../../../plugins/builders/pastWeeks'
import { NEW_USER } from '../../../plugins/builders/setupDrafts'
import { TODAY } from '../../../plugins/clock'
import { it } from '../../../plugins/it/ownPace'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveSetup, a pace that the person sets', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['1 kg a week', { ...NO_OWN_PACE, kgPerWeek: -1 }, { kcal: 1620, kgPerWeek: -1, days: 105 }],
    ['in 12 weeks', paceTowards(addDays(TODAY, 84), -15, TODAY), { kcal: 1280, kgPerWeek: -1.25, days: 84 }],
    ['1600 kcal', { ...NO_OWN_PACE, kcalPerDay: 1600 }, { kcal: 1600, kgPerWeek: -1.01, days: 112 }],
  ] as const)(
    '%s: the setup, the goal page, the target of today and the date agree',
    async ([, own, expected], { app, him, draft, state }) => {
      await person(him)
      const { user } = await app.ask(profile.get, {})
      const answers = draft(own)
      const result = resultOf(answers, NEW_USER)
      assert(result, 'no result')
      const shown = wayOf(result, TODAY)
      expect(shown.kcal).toBe(expected.kcal)
      expect(shown.kgPerWeek).toBeCloseTo(expected.kgPerWeek, 1)
      expect(Math.abs(daysBetween(TODAY, shown.date ?? TODAY) - expected.days)).toBeLessThan(3)

      await saveSetup({ draft: answers, hasNewWeight: true, goal: goalOf(answers, TODAY), result })
      const now = await state()
      expect((await app.ask(goals.list, {})).current).toMatchObject(own)
      expect(now.current?.energy).toBe(shown.kcal)
      expect(now.advice).toMatchObject({ energy: shown.kcal, plan: { target: shown.kcal, limit: null } })
      expect(now.forecast.date).toBe(shown.date)

      const body = targetBody(user, now)
      assert(body, 'no body')
      const page = planGoal(savedGoal(now), { body, state: now, cfg: energyConfig(), own: {} })
      expect(page).toMatchObject({ saved: true, energy: shown.kcal, date: shown.date })
      expect(page.planned.energy).toBe(shown.kcal)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['metric', 'imperial'] as const)(
    'a preset and the same number typed by hand give one target, one day and one line ahead, %s',
    async (unitSystem, { him, draft, state }) => {
      await person(him)
      for (const pace of ['easy', 'normal', 'fast'] as const) {
        const preset: Draft = { ...draft(NO_OWN_PACE), unitSystem, pace, own: null, typed: null }
        const custom: Draft = { ...preset, ...withPace(preset, 'custom', 0) }
        const seen = []
        for (const answers of [preset, custom]) {
          const result = resultOf(answers, NEW_USER)
          await saveSetup({ draft: answers, hasNewWeight: true, goal: goalOf(answers, TODAY), result })
          const { goal, current, advice, forecast } = await state()
          expect(goal?.pace).toBe(answers.pace)
          expect(result && wayOf(result, TODAY)).toMatchObject({ kcal: current?.energy, date: forecast.date })
          seen.push({ current, plan: advice.plan, forecast })
        }
        expect(seen[1]).toEqual(seen[0])
      }
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays the pace that was chosen, in kg, when the weight has changed', async ({ app, him, state }) => {
    const id = await person(him)
    const goal = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
    await app.ask(goals.save, { query: { date: TODAY }, body: goal })
    await weighed(id, TODAY, 85)
    const { goal: saved, pace } = await state()
    expect(saved).toMatchObject({ pace: 'normal', kgPerWeek: -0.47 })
    expect(pace.kgPerWeek).toBeCloseTo(-0.47, 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps pounds a week as they were typed', async ({ him, draft, state }) => {
    await person(him)
    const own = { ...NO_OWN_PACE, kgPerWeek: -lbToKg(2.2) }
    const result = resultOf(draft(own), NEW_USER)
    assert(result, 'no result')
    await saveSetup({ draft: draft(own), hasNewWeight: true, goal: goalOf(draft(own), TODAY), result })
    const { goal, advice, current } = await state()
    expect(kgToLb(goal?.kgPerWeek ?? NaN).toFixed(2)).toBe('-2.20')
    expect(result.targets.energy).toBe(1620)
    expect([advice.plan.target, current?.energy]).toEqual([1620, 1620])
  })
})
