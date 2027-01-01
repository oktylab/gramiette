import { describe, expect } from 'vitest'
import { type Goal, type GoalInput, type GoalList, goals } from '@/shared/schemas/energy/goals'
import { addDays } from '@/shared/utils/days'
import { readings } from '@/shared/schemas/body/readings'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('today', '2026-12-28')
  .extend(
    'listed',
    ({ app }) =>
      (): Promise<GoalList> =>
        app.ask(goals.list, {}),
  )
  .extend('save', ({ app, today }) => async (body: GoalInput): Promise<Goal> => {
    return (await app.ask(goals.add, { query: { date: today }, body })).item
  })
  .extend('weighs', ({ app }) => async (date: string, value: number): Promise<void> => {
    await app.ask(readings.add, { body: { date, kind: 'weight', value } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the goals of a person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begin when the direction changes, with the weight of that day, and end where the next begins', async ({
    today,
    listed,
    save,
    weighs,
  }) => {
    expect(await listed()).toEqual({ items: [], current: null })
    await weighs(addDays(today, -3), 82)
    const lose = await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, startedOn: addDays(today, -40) })
    expect(lose, 'nobody weighed themselves before it').toMatchObject({ taper: true, startKg: null, endedOn: null })
    const hold = await save({ kind: 'maintain', pctPerWeek: -0.5 })
    expect(hold, 'who holds has no pace, whatever was sent').toMatchObject({
      kind: 'maintain',
      pctPerWeek: 0,
      startedOn: today,
      startKg: 82,
    })
    expect(await listed()).toEqual({ items: [hold, { ...lose, endedOn: today }], current: hold })

    const gain = await save({ kind: 'gain', pctPerWeek: 0.15 })
    expect((await listed()).items, 'a goal changed on its first day was none').toEqual([
      gain,
      { ...lose, endedOn: today },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('change in what was sent while the direction stays, and take their first day along', async ({
    today,
    listed,
    save,
  }) => {
    const before = await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, taper: false })
    const after = await save({ kind: 'lose', pctPerWeek: -0.7 })
    expect(after).toEqual({ ...before, pctPerWeek: -0.7 })
    expect(await save({ kind: 'lose', pctPerWeek: -0.7, targetKg: null })).toEqual({ ...after, targetKg: null })
    expect((await listed()).items).toHaveLength(1)

    await save({ kind: 'maintain', pctPerWeek: 0, startedOn: addDays(today, -10) })
    const [hold] = (await listed()).items
    expect(hold, 'a goal set to begin before the one that runs').toMatchObject({ kind: 'maintain', endedOn: null })
    expect((await listed()).items, 'takes its place').toHaveLength(1)
    const moved = await save({ kind: 'maintain', pctPerWeek: 0, startedOn: addDays(today, -20) })
    expect(moved.startedOn).toBe('2026-12-08')
    expect(await listed(), 'moved to another day, and not doubled').toEqual({ items: [moved], current: moved })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have the pace of the person: kilos a week, a day to be there or calories, whatever came last', async ({
    save,
  }) => {
    const losing = { kind: 'lose', pctPerWeek: -0.5, targetKg: 70 } as const
    const none = { pace: null, kgPerWeek: null, reachOn: null, kcalPerDay: null }
    const ways = [
      { kgPerWeek: -0.4 },
      { kgPerWeek: -0.7, reachOn: '2027-04-01' },
      { kcalPerDay: 1750 },
      { pace: 'easy' },
      {},
    ] as const
    for (const way of ways)
      expect.soft(await save({ ...losing, ...way }), JSON.stringify(way)).toMatchObject({ ...none, ...way })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused where nobody should go, and taken up to there', async ({ app, today, save }) => {
    const possible = [
      { kind: 'lose', pctPerWeek: -1 },
      { kind: 'lose', pctPerWeek: -0.1 },
      { kind: 'recomp', pctPerWeek: -0.4 },
      { kind: 'recomp', pctPerWeek: -0.05 },
      { kind: 'gain', pctPerWeek: 0.05 },
      { kind: 'gain', pctPerWeek: 0.5 },
    ] as const
    for (const goal of possible) expect.soft(await save(goal), JSON.stringify(goal)).toMatchObject(goal)

    const losing = { kind: 'lose', pctPerWeek: -0.5, targetKg: 70 }
    const wrong = {
      'losing by gaining': { ...losing, pctPerWeek: 0.5 },
      'losing at no pace': { ...losing, pctPerWeek: 0 },
      'losing faster than 1 %': { ...losing, pctPerWeek: -1.01 },
      'losing slower than 0.1 %': { ...losing, pctPerWeek: -0.09 },
      'changing faster than 0.4 %': { kind: 'recomp', pctPerWeek: -0.41 },
      'gaining faster than 0.5 %': { kind: 'gain', pctPerWeek: 0.51 },
      'a goal of 24.9 kg': { ...losing, targetKg: 24.9 },
      'a goal of 400.1 kg': { ...losing, targetKg: 400.1 },
      'a field nobody knows': { ...losing, speed: 'fast' },
      'kilos that go up': { ...losing, kgPerWeek: 0.4 },
      'kilos and calories at once': { ...losing, kgPerWeek: -0.4, kcalPerDay: 1750 },
      '799 kcal a day': { ...losing, kcalPerDay: 799 },
      'a day without a pace': { ...losing, reachOn: '2027-04-01' },
      'a day with nothing to reach': { ...losing, kgPerWeek: -0.4, reachOn: '2027-04-01', targetKg: null },
      'a word nobody knows': { ...losing, pace: 'slow' },
    }
    for (const [what, body] of Object.entries(wrong))
      expect.soft(await app.refusal(goals.add, { query: { date: today }, body }), what).toBe('invalid_input')
  })
})
