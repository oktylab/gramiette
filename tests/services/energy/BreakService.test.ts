import { describe, expect, vi } from 'vitest'
import { breaks } from '@/contracts/breaks'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { person, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/**
 * `today`: the day it is, on the clock too, and `query`: the same as it is sent; `weighsIn()`: a person of 30 and 80 kg;
 * `set`: the targets of a person; `onPlan(targets)`: that person with them, or others;
 * `start(days)`: the break that begins; `targetsOn(date)`: what holds on a day
 */
const it = base
  .extend('today', () => {
    vi.setSystemTime('2026-12-28')
    return '2026-12-28'
  })
  .extend('query', ({ today }) => ({ date: today }))
  .extend('set', { energy: 2000, protein: 160, carbohydrate: 180, fat: 70 })
  .extend(
    'weighsIn',
    ({ app: _app, today }) =>
      async () =>
        weighed(await person({ birthYear: 1996 }), today, 80),
  )
  .extend('onPlan', ({ app, set, weighsIn }) => async (all: MacroTargets = set) => {
    await weighsIn()
    await app.ask(targets.save, { body: { effectiveFrom: '2026-06-01', targets: all } })
  })
  .extend('start', ({ app, query }) => async (days: number) => {
    const answer = await app.ask(breaks.start, { query, body: { days } })
    return answer.break
  })
  .extend(
    'targetsOn',
    ({ app }) =>
      async (date: string) =>
        (await app.ask(targets.get, { query: { date } })).base,
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('start', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('eats at the burn for a week, then goes back by itself', async ({ app, query, set, onPlan, start, targetsOn }) => {
    await onPlan()
    const week = { from: '2026-12-28', until: '2027-01-03' }
    expect(await start(7)).toEqual(week)
    expect(await app.ask(energy.get, { query })).toMatchObject({ break: week, due: false })
    // the burn is 2670; 670 kcal more at 4 kcal a gram are 167.5 g more carbohydrate, to the nearest 5 g
    expect(await targetsOn('2026-12-28')).toEqual({ energy: 2670, protein: 160, carbohydrate: 350, fat: 70 })
    expect(await targetsOn('2027-01-03')).toMatchObject({ energy: 2670 })
    expect(await targetsOn('2027-01-04')).toEqual(set)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds no carbohydrate for someone who has no target for it', async ({ onPlan, start, targetsOn }) => {
    await onPlan({ energy: 2000 })
    await start(1)
    expect(await targetsOn('2026-12-28')).toEqual({ energy: 2670 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on when the goal ends meanwhile', async ({ app, query, set, onPlan, start, targetsOn }) => {
    await onPlan()
    await app.ask(goals.save, {
      query,
      body: { kind: 'lose', pctPerWeek: -0.5, startedOn: '2026-11-28' },
    })
    const week = await start(7)
    await app.ask(goals.save, { query, body: { kind: 'maintain', pctPerWeek: 0 } })
    expect(await app.ask(energy.get, { query })).toMatchObject({ break: week, goal: { kind: 'maintain' } })
    expect(await targetsOn('2027-01-04')).toEqual(set)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a second one, one without targets, and more than four weeks', async ({
    app,
    today,
    query,
    set,
    weighsIn,
    start,
  }) => {
    await weighsIn()
    expect(await app.refusal(breaks.start, { query, body: { days: 7 } })).toBe('not_ready')
    await app.ask(targets.save, { body: { effectiveFrom: today, targets: set } })
    expect(await app.refusal(breaks.start, { query, body: { days: 29 } })).toBe('invalid_input')
    await start(28)
    expect(await app.refusal(breaks.start, { query, body: { days: 7 } })).toBe('break_running')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('end', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back at once when ended, and ending twice does nothing', async ({
    app,
    query,
    set,
    onPlan,
    start,
    targetsOn,
  }) => {
    await onPlan()
    await start(7)
    expect(await app.ask(breaks.end, { query })).toEqual({ break: null })
    expect(await targetsOn('2026-12-28')).toEqual(set)
    expect(await app.ask(energy.get, { query })).toMatchObject({ break: null })

    const { history } = await app.ask(targets.get, { query })
    // the day of the break has its targets of before again, and nothing is left of the day after it
    expect(history).toMatchObject([
      { effectiveFrom: '2026-06-01', targets: set },
      { effectiveFrom: '2026-12-28', targets: set },
    ])
    await app.ask(breaks.end, { query })
    expect(await app.ask(targets.get, { query })).toEqual({ current: set, base: set, delta: 0, history })
  })
})
