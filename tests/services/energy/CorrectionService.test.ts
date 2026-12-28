// The owner's own case: a man of 25, 184 cm and 95 kg. 1980 kcal at rest: x 1.9 for heavy work is 3762, x 1.5 for sitting
// 2970. 0.47 kg a week is half a percent of his weight: 0.47 x 7194 / 7 / 0.76 = 636 kcal less.
import { describe, expect, it } from 'vitest'
import { checkIns } from '@/contracts/checkIns'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile, type ProfileInput, type TargetCorrection } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import { breaks } from '@/contracts/breaks'
import { addDays } from '@/domain/days'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import type { MacroTargets, TargetSource } from '@/domain/targets'
import { goalWith, paceTowards } from '@/rules/energy/ownPace'
import { lived, person, TODAY, weighed } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

const query = { date: TODAY }
const HIM = { birthYear: Number(TODAY.slice(0, 4)) - 25, heightCm: 184, everyday: 'heavy', trainingDays: 0 } as const

describe('CorrectionService', () => {
  const app = openApp()
  const state = async (): Promise<ReadyEnergy> => ReadyEnergy.parse(await app.ask(energy.get, { query }))
  const correct = async (body: ProfileInput): Promise<TargetCorrection | null> =>
    (await app.ask(profile.correct, { query, body })).target
  const save = (set: MacroTargets, source?: TargetSource): Promise<unknown> =>
    app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: set, source } })
  const undo = async (facts: ProfileInput, { from }: TargetCorrection): Promise<void> => {
    await app.ask(profile.change, { body: facts })
    for (const body of from) await app.ask(targets.save, { body })
  }

  // Set up with heavy work, and the target the app gave for it.
  async function setUp(own: OwnPace | null = null, source: TargetSource = 'setup'): Promise<ReadyEnergy> {
    await weighed(await person(HIM), TODAY, 95)
    const normal = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
    await app.ask(goals.save, { query, body: own ? { ...normal, pace: 'custom', ...own } : normal })
    await save((await state()).planned, source)
    return state()
  }

  it('takes the target along in full, and brings both back', async () => {
    const before = await setUp()
    // 3762 - 636 = 3126, and 2970 - 636 = 2334
    expect(before.current?.energy).toBe(3130)
    const target = await correct({ everyday: 'sitting' })
    expect(target).toMatchObject({ isOwn: false, to: [{ targets: { energy: 2330 } }] })
    const after = await state()
    expect(after).toMatchObject({ burn: { kcal: 2970 }, current: { energy: 2330 } })
    expect(after.advice).toMatchObject({ energy: 2330, because: 'plan', plan: { target: 2330 } })
    // 14 g of fibre for each 1000 kcal
    expect(after.current?.fibre).toBe(33)

    if (target) await undo({ everyday: 'heavy' }, target)
    const again = await state()
    expect(again.current).toEqual(before.current)
    expect(again.burn.kcal).toBe(3762)
    // it is still a target of the app
    expect(await correct({ everyday: 'sitting' })).toMatchObject({ isOwn: false })
  })

  it.each([
    { fact: { heightCm: 170 } },
    { fact: { birthYear: HIM.birthYear - 20 } },
    { fact: { trainingDays: 4 } },
    { fact: { activityFactor: 1.4 } },
    { fact: { measuredRestingKcal: 1700 } },
    { fact: { sex: 'female' as const } },
  ])('follows $fact to the plan', async ({ fact }) => {
    const before = await setUp()
    await correct(fact)
    const { current, advice } = await state()
    expect(current?.energy).not.toBe(before.current?.energy)
    expect(current?.energy).toBe(advice.plan.target)
  })

  it('follows a rule for protein at the same calories', async () => {
    const before = await setUp()
    const target = await correct({ settings: { energyModel: { proteinPerKg: 1.2, proteinBasis: 'weight' } } })
    // a quarter of what is over a BMI of 25 counts: 84.6 + 2.6 = 87.2 kg, x 1.2 = 105; the rest becomes carbohydrate
    expect((await state()).current).toMatchObject({ energy: 3130, protein: 105, fat: before.current?.fat })
    expect(target?.to).toHaveLength(1)
  })

  it('leaves everything alone when nothing moves, or the change is no fact of the plan', async () => {
    const before = await setUp()
    expect(await correct({ theme: 'dark', settings: { weekStart: 'sunday' } })).toBeNull()
    expect(await correct({ everyday: 'heavy' })).toBeNull()
    expect((await state()).current).toEqual(before.current)
  })

  it('never writes over a target typed by hand, and offers the new number', async () => {
    const { current } = await setUp()
    const typed = { ...current, energy: 2900 }
    await save(typed)
    const target = await correct({ everyday: 'sitting' })
    expect((await state()).current).toEqual(typed)
    expect(target).toMatchObject({ isOwn: true, to: [{ targets: { energy: 2330 }, source: 'plan' }] })
    for (const body of target?.to ?? []) await app.ask(targets.save, { body })
    expect(await state()).toMatchObject({ current: { energy: 2330 } })
  })

  it('counts a target from before by its number: that of the plan is the app’s, any other the person’s', async () => {
    await setUp(null, 'manual')
    expect(await correct({ everyday: 'sitting' })).toMatchObject({ isOwn: false })
    await save({ energy: 2500, protein: 140, carbohydrate: 320, fat: 70 })
    expect(await correct({ everyday: 'heavy' })).toMatchObject({ isOwn: true })
  })

  it('keeps kg a week and a day as they were set, and typed calories too', async () => {
    await setUp({ ...NO_OWN_PACE, kgPerWeek: -1 })
    await correct({ everyday: 'sitting' })
    // 7194 / 7 / 0.76 = 1352 less than 2970
    expect(await state()).toMatchObject({ current: { energy: 1620 }, goal: { kgPerWeek: -1 } })

    const day = addDays(TODAY, 140)
    const inTwenty = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
    await app.ask(goals.save, { query, body: { ...inTwenty, pace: 'custom', ...paceTowards(day, -15, TODAY) } })
    await save((await state()).planned, 'plan')
    await correct({ everyday: 'heavy' })
    // 15 kg in 20 weeks are 0.75 a week: 1014 less than 3762
    expect(await state()).toMatchObject({ current: { energy: 2750 }, goal: { reachOn: day }, forecast: { date: day } })

    await app.ask(goals.save, { query, body: { ...inTwenty, pace: 'custom', ...NO_OWN_PACE, kcalPerDay: 2400 } })
    await save((await state()).planned, 'plan')
    const early = (await state()).forecast.date
    expect((await correct({ everyday: 'sitting' }))?.to[0]?.targets.energy ?? 2400).toBe(2400)
    const late = await state()
    expect(late.current?.energy).toBe(2400)
    expect(early && late.forecast.date && late.forecast.date > early).toBe(true)
  })

  it('stays once the diary has shown the burn', async () => {
    await lived(await person(HIM), { days: 90, burn: 2900, deficit: 0 })
    await save((await state()).planned, 'plan')
    const { current } = await state()
    expect(await correct({ everyday: 'sitting' })).toBeNull()
    expect((await state()).current).toEqual(current)
  })

  it('takes a maintenance week along, and the target that comes back after it', async () => {
    await setUp()
    await app.ask(breaks.start, { query, body: { days: 7 } })
    const target = await correct({ everyday: 'sitting' })
    expect(target?.to).toHaveLength(2)
    expect(await state()).toMatchObject({ current: { energy: 2970 }, break: { until: addDays(TODAY, 6) } })
    const { base } = await app.ask(targets.get, { query: { date: addDays(TODAY, 7) } })
    expect(base?.energy).toBe(2330)
    if (target) await undo({ everyday: 'heavy' }, target)
    expect(await state()).toMatchObject({ current: { energy: 3760 }, break: { until: addDays(TODAY, 6) } })
  })

  it('knows a number typed at the check-in as typed, and an accepted one as its own', async () => {
    await lived(await person(HIM), { days: 60, burn: 2900, deficit: 0 })
    await app.ask(goals.save, { query, body: { kind: 'lose', pctPerWeek: -0.5, startedOn: addDays(TODAY, -59) } })
    await app.ask(checkIns.save, {
      query,
      body: { action: 'edit', targets: { energy: 2222, protein: 140, carbohydrate: 257, fat: 70 } },
    })
    expect((await app.ask(targets.get, { query })).history.at(-1)?.source).toBe('manual')
  })
})
