// The owner's own case: a man of 25, 184 cm and 95 kg, mostly sitting. 1980 kcal at rest x 1.5 = 2970. To 80 kg.
import { assert, describe, expect } from 'vitest'
import { energyConfig } from '@/config/settings/energy'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import { addDays, daysBetween } from '@/domain/days'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import { kgToLb, lbToKg } from '@/domain/units'
import { type Draft, goalOf, resultOf } from '@/features/setup/draft'
import { wayOf, withPace } from '@/features/setup/draftPace'
import { saveSetup } from '@/features/setup/saveSetup'
import { savedGoal } from '@/features/you/plan/goalDraft'
import { planGoal } from '@/features/you/plan/goalPlan'
import { targetBody } from '@/rules/energy/targetBody'
import { goalWith, paceTowards } from '@/rules/energy/ownPace'
import { ate, person, TODAY, weighed } from '../../plugins/builders/pastWeeks'
import { NEW_USER, setupDraft } from '../../plugins/builders/setupDrafts'
import { it as base } from '../../plugins/it'
import { pageOnEngine } from '../../plugins/pageOnEngine'

/**
 * `app`: the engine the page asks; `him`: the facts of the man; `draft(own)`: his answers with a pace of his own;
 * `state()`: his energy today; `followed(own)`: the same after four weeks on the plan, and the day it was `due` at first
 */
const it = base
  .extend('app', ({ app }) => {
    pageOnEngine()
    return app
  })
  .extend('him', {
    sex: 'male',
    birthYear: Number(TODAY.slice(0, 4)) - 25,
    heightCm: 184,
    everyday: 'sitting',
    trainingDays: 0,
  } as const)
  .extend('draft', ({ him }) => (own: OwnPace): Draft => {
    return setupDraft({ ...him, weightKg: 95, pace: 'custom', targetKg: 80, own, typed: own })
  })
  .extend('state', ({ app }) => async (): Promise<ReadyEnergy> => {
    return ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
  })
  .extend(
    'followed',
    ({ app, him, draft, state }) =>
      async (own: OwnPace): Promise<{ now: ReadyEnergy; due: string }> => {
        const id = await person(him)
        const start = addDays(TODAY, -28)
        const result = resultOf(draft(own), NEW_USER)
        assert(result, 'no result')
        const { targets: first, forecast } = result
        // the same weeks, moved into the past
        const reachOn = own.reachOn && addDays(own.reachOn, -28)
        await app.ask(goals.save, {
          query: { date: start },
          body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 80, startedOn: start, ...own, reachOn },
        })
        await app.ask(targets.save, { body: { effectiveFrom: start, targets: first } })
        // a diet takes about a kg of water in its first week, which the plan leaves out
        const kg = forecast.days.slice(0, 29).map((day, at) => day.kg - Math.min(1, at / 7))
        await Promise.all(kg.map((value, at) => weighed(id, addDays(start, at), value)))
        await ate(id, start, Array<number>(28).fill(first.energy))
        return { now: await state(), due: addDays(start, forecast.daysToGoal ?? NaN) }
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveSetup, a pace that the person sets', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    // 26.2 % of 95 kg is 24.9 kg of fat: 7194 kcal in a kg, so 1 kg a week is 7194 / 7 / 0.76 = 1352 less to eat
    ['1 kg a week', { ...NO_OWN_PACE, kgPerWeek: -1 }, { kcal: 1620, kgPerWeek: -1, days: 105 }],
    // 15 kg in 12 weeks: 1.25 kg a week, 1690 less
    ['in 12 weeks', paceTowards(addDays(TODAY, 84), -15, TODAY), { kcal: 1280, kgPerWeek: -1.25, days: 84 }],
    // 1370 x 0.76 x 7 / 7194 = 1.01 kg in the first week. Each kg lost takes 18 / 0.76 = 23.7 kcal of the 1370, 1192 on
    // average, and a kg holds less with less fat, 6750 on average: 15 x 6750 / 7 / 0.76 / 1192 = 16 weeks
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
    // half a percent of 95 kg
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
    // 2.2 lb are 0.998 kg: 1349 less than 2970
    expect(result.targets.energy).toBe(1620)
    expect([advice.plan.target, current?.energy]).toEqual([1620, 1620])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveSetup, a pace that was followed for four weeks', () => {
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
    // not moved by more than the doubt of a month: a week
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
