// The owner's own case: a man of 25, 184 cm and 95 kg, mostly sitting. 1980 kcal at rest x 1.5 = 2970. To 80 kg.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import { energyConfig } from '@/config/settings/energy'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import { addDays, daysBetween } from '@/domain/days'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import { kgToLb, lbToKg } from '@/domain/units'
import { answerRequest } from '@/entrypoints/api/router'
import { type Draft, goalOf, resultOf } from '@/features/setup/draft'
import { wayOf, withPace } from '@/features/setup/draftPace'
import { saveSetup } from '@/features/setup/saveSetup'
import { savedGoal } from '@/features/you/plan/goalDraft'
import { planGoal } from '@/features/you/plan/goalPlan'
import { targetBody } from '@/rules/energy/targetBody'
import { engine } from '@/page/api/engine'
import { goalWith, paceTowards } from '@/rules/energy/ownPace'
import { ate, person, TODAY, weighed } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

const known = { measuredRestingKcal: null, lifeStage: 'none', settings: APP_SETTINGS.defaults } as const
const him = {
  sex: 'male',
  birthYear: Number(TODAY.slice(0, 4)) - 25,
  heightCm: 184,
  everyday: 'sitting',
  trainingDays: 0,
} as const
const draft = (own: OwnPace): Draft => ({
  ...him,
  calcAs: null,
  weightKg: 95,
  activityFactor: null,
  goal: 'lose',
  pace: 'custom',
  targetKg: 80,
  stored: null,
  own,
  typed: own,
  unitSystem: 'metric',
})
const aKiloAWeek = { ...NO_OWN_PACE, kgPerWeek: -1 }
const inTwelveWeeks = paceTowards(addDays(TODAY, 84), -15, TODAY)
const on1600 = { ...NO_OWN_PACE, kcalPerDay: 1600 }

describe('a pace that the person sets', () => {
  const app = openApp()
  const state = async (): Promise<ReadyEnergy> =>
    ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))

  beforeEach(() => {
    vi.spyOn(engine, 'fetch').mockImplementation((path, init) =>
      answerRequest(new Request(`http://localhost${path}`, init)),
    )
  })

  it.each([
    // 26.2 % of 95 kg is 24.9 kg of fat: 7194 kcal in a kg, so 1 kg a week is 7194 / 7 / 0.76 = 1352 less to eat
    ['1 kg a week', aKiloAWeek, { kcal: 1620, kgPerWeek: -1, days: 105 }],
    // 15 kg in 12 weeks: 1.25 kg a week, 1690 less
    ['in 12 weeks', inTwelveWeeks, { kcal: 1280, kgPerWeek: -1.25, days: 84 }],
    // 1370 x 0.76 x 7 / 7194 = 1.01 kg in the first week. Each kg lost takes 18 / 0.76 = 23.7 kcal of the 1370, 1192 on
    // average, and a kg holds less with less fat, 6750 on average: 15 x 6750 / 7 / 0.76 / 1192 = 16 weeks
    ['1600 kcal', on1600, { kcal: 1600, kgPerWeek: -1.01, days: 112 }],
  ])('%s: the setup, the goal page, the target of today and the date agree', async (_, own, expected) => {
    await person(him)
    const { user } = await app.ask(profile.get, {})
    const answers = draft(own)
    const result = resultOf(answers, known)
    if (!result) throw new Error('no result')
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
    if (!body) throw new Error('no body')
    const page = planGoal(savedGoal(now), { body, state: now, cfg: energyConfig(), own: {} })
    expect(page).toMatchObject({ saved: true, energy: shown.kcal, date: shown.date })
    expect(page.planned.energy).toBe(shown.kcal)
  })

  it.each(['metric', 'imperial'] as const)(
    'a preset and the same number typed by hand give one target, one day and one line ahead, %s',
    async (unitSystem) => {
      await person(him)
      for (const pace of ['easy', 'normal', 'fast'] as const) {
        const preset: Draft = { ...draft(NO_OWN_PACE), unitSystem, pace, own: null, typed: null }
        const custom: Draft = { ...preset, ...withPace(preset, 'custom', 0) }
        const seen = []
        for (const answers of [preset, custom]) {
          const result = resultOf(answers, known)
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

  it('stays the pace that was chosen, in kg, when the weight has changed', async () => {
    const id = await person(him)
    // half a percent of 95 kg
    const goal = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
    await app.ask(goals.save, { query: { date: TODAY }, body: goal })
    await weighed(id, TODAY, 85)
    const { goal: saved, pace } = await state()
    expect(saved).toMatchObject({ pace: 'normal', kgPerWeek: -0.47 })
    expect(pace.kgPerWeek).toBeCloseTo(-0.47, 5)
  })

  it('keeps pounds a week as they were typed', async () => {
    await person(him)
    const own = { ...NO_OWN_PACE, kgPerWeek: -lbToKg(2.2) }
    const result = resultOf(draft(own), known)
    if (!result) throw new Error('no result')
    await saveSetup({ draft: draft(own), hasNewWeight: true, goal: goalOf(draft(own), TODAY), result })
    const { goal, advice, current } = await state()
    expect(kgToLb(goal?.kgPerWeek ?? NaN).toFixed(2)).toBe('-2.20')
    // 2.2 lb are 0.998 kg: 1349 less than 2970
    expect(result.targets.energy).toBe(1620)
    expect([advice.plan.target, current?.energy]).toEqual([1620, 1620])
  })

  it.each([
    ['1 kg a week', aKiloAWeek],
    ['in 12 weeks', inTwelveWeeks],
    ['1600 kcal', on1600],
  ])('%s, four weeks later, on a diary that follows the plan', async (_, own) => {
    const id = await person(him)
    const start = addDays(TODAY, -28)
    const result = resultOf(draft(own), known)
    if (!result) throw new Error('no result')
    const { targets: first, forecast } = result
    // the same weeks, moved into the past
    const reachOn = own.reachOn && addDays(own.reachOn, -28)
    await app.ask(goals.save, {
      query: { date: start },
      body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 80, startedOn: start, ...own, reachOn },
    })
    await app.ask(targets.save, { body: { effectiveFrom: start, targets: first } })
    // a diet takes about a kg of water in its first week, which the plan leaves out
    for (let day = 0; day <= 28; day++)
      await weighed(id, addDays(start, day), (forecast.days[day]?.kg ?? NaN) - Math.min(1, day / 7))
    await ate(
      id,
      start,
      Array.from({ length: 28 }, () => first.energy),
    )

    const now = await state()
    expect(['onTrack', 'eatLess']).toContain(now.advice.verdict)
    expect(now.advice.notes).not.toContain('least')
    // the day has not moved by more than the doubt of a month: a week
    const before = addDays(start, forecast.daysToGoal ?? NaN)
    expect(Math.abs(daysBetween(before, now.forecast.date ?? TODAY))).toBeLessThan(8)
    if (own.kcalPerDay) expect(now.advice).toMatchObject({ verdict: 'onTrack', energy: 1600 })
    // a week stays what it is; towards a day it is what is left over the 8 weeks that are left
    const asked = own.reachOn ? (80 - now.body.trendKg) / 8 : own.kgPerWeek
    if (!own.kcalPerDay) expect(now.advice.plan.kgPerWeek).toBeCloseTo(asked ?? NaN, 1)
  })
})
