import { describe, expect } from 'vitest'
import { breaks } from '@/contracts/breaks'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import type { MacroTargets } from '@/domain/targets'
import { person, TODAY, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/**
 * `query`: today; `set`: the targets of a person; `onPlan(targets)`: a person of 80 kg who has them, or others;
 * `start(days)`: the break that begins; `targetsOn(date)`: what holds on a day
 */
const it = base
  .extend('query', { date: TODAY })
  .extend('set', { energy: 2000, protein: 160, carbohydrate: 180, fat: 70 })
  .extend('onPlan', ({ app, set }) => async (all: MacroTargets = set) => {
    await weighed(await person(), TODAY, 80)
    await app.ask(targets.save, { body: { effectiveFrom: addDays(TODAY, -200), targets: all } })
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
    const week = { from: TODAY, until: addDays(TODAY, 6) }
    expect(await start(7)).toEqual(week)
    expect(await app.ask(energy.get, { query })).toMatchObject({ break: week, due: false })
    // the burn is 2670; 670 kcal more at 4 kcal a gram are 167.5 g more carbohydrate, to the nearest 5 g
    expect(await targetsOn(TODAY)).toEqual({ energy: 2670, protein: 160, carbohydrate: 350, fat: 70 })
    expect(await targetsOn(addDays(TODAY, 6))).toMatchObject({ energy: 2670 })
    expect(await targetsOn(addDays(TODAY, 7))).toEqual(set)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds no carbohydrate for someone who has no target for it', async ({ onPlan, start, targetsOn }) => {
    await onPlan({ energy: 2000 })
    await start(1)
    expect(await targetsOn(TODAY)).toEqual({ energy: 2670 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on when the goal ends meanwhile', async ({ app, query, set, onPlan, start, targetsOn }) => {
    await onPlan()
    await app.ask(goals.save, {
      query,
      body: { kind: 'lose', pctPerWeek: -0.5, startedOn: addDays(TODAY, -30) },
    })
    const week = await start(7)
    await app.ask(goals.save, { query, body: { kind: 'maintain', pctPerWeek: 0 } })
    expect(await app.ask(energy.get, { query })).toMatchObject({ break: week, goal: { kind: 'maintain' } })
    expect(await targetsOn(addDays(TODAY, 7))).toEqual(set)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a second one, one without targets, and more than four weeks', async ({ app, query, set, start }) => {
    await weighed(await person(), TODAY, 80)
    expect(await app.refusal(breaks.start, { query, body: { days: 7 } })).toBe('not_ready')
    await app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: set } })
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
    expect(await targetsOn(TODAY)).toEqual(set)
    expect(await app.ask(energy.get, { query })).toMatchObject({ break: null })

    const after = await app.ask(targets.get, { query })
    await app.ask(breaks.end, { query })
    expect(await app.ask(targets.get, { query })).toEqual(after)
  })
})
