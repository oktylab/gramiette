import { describe, expect } from 'vitest'
import { checkIns, type CheckInInput } from '@/contracts/checkIns'
import { goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { lived, person, energyToday } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'

/**
 * `query`: today; `set`: the targets so far; `eatsTooMuch(goal)`: two months at 80 kg with as much food as burn, while
 * the goal asks for less; `decide(body)`: the check-in that is kept; `history()`: all of them; `targetsNow()`: the
 * targets that hold today
 */
const it = base
  .extend('query', { date: TODAY })
  .extend('set', { energy: 2500, protein: 150, carbohydrate: 280, fat: 80 })
  .extend('eatsTooMuch', ({ app, query, set }) => async (goal: { targetKg?: number } = {}) => {
    await lived(await person(), { days: 60, burn: 2500, deficit: 0 })
    await app.ask(targets.save, { body: { effectiveFrom: addDays(TODAY, -200), targets: set } })
    const body = { kind: 'lose', pctPerWeek: -0.6, startedOn: addDays(TODAY, -59), ...goal } as const
    await app.ask(goals.save, { query, body })
  })
  .extend(
    'decide',
    ({ app, query }) =>
      async (body: CheckInInput) =>
        (await app.ask(checkIns.save, { query, body })).checkIn,
  )
  .extend(
    'history',
    ({ app }) =>
      async () =>
        (await app.ask(checkIns.list, {})).history,
  )
  .extend(
    'targetsNow',
    ({ app, query }) =>
      () =>
        app.ask(targets.get, { query }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('accepts the proposal: a record of it, and new targets from today', async ({
    app,
    set,
    eatsTooMuch,
    decide,
    history,
    targetsNow,
  }) => {
    await eatsTooMuch()
    const { proposed, advice, due } = await energyToday(app)
    expect(advice.verdict).toBe('eatLess')
    expect(due).toBe(true)

    const accepted = await decide({ action: 'accept' })
    expect(accepted).toMatchObject({
      date: TODAY,
      status: 'accepted',
      verdict: 'eatLess',
      modelVersion: 4,
      previous: set,
      proposed,
      applied: proposed,
    })
    expect(await history()).toEqual([accepted])
    const { base, history: versions } = await targetsNow()
    expect(base).toEqual(proposed)
    expect(versions.at(-1)).toMatchObject({ source: 'checkin', effectiveFrom: TODAY })
    expect(await energyToday(app)).toMatchObject({ due: false, last: accepted })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes one decision a day, because each is a step towards the plan', async ({
    app,
    query,
    eatsTooMuch,
    decide,
    targetsNow,
  }) => {
    await eatsTooMuch()
    await decide({ action: 'accept' })
    const before = await targetsNow()
    expect(await app.refusal(checkIns.save, { query, body: { action: 'accept' } })).toBe('already_checked_in')
    expect(await targetsNow()).toEqual(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the targets when skipped, and still takes a decision that day', async ({
    set,
    eatsTooMuch,
    decide,
    history,
    targetsNow,
  }) => {
    await eatsTooMuch()
    expect(await decide({ action: 'skip' })).toMatchObject({ status: 'skipped', applied: null })
    expect((await targetsNow()).base).toEqual(set)

    const accepted = await decide({ action: 'accept' })
    expect(await history()).toEqual([accepted])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('proposes to hold once the goal weight is there', async ({ app, eatsTooMuch, decide }) => {
    await eatsTooMuch({ targetKg: 85 })
    const { pace, advice, burn } = await energyToday(app)
    expect(pace).toMatchObject({ reached: true, kgPerWeek: 0 })
    expect(advice.verdict).toBe('reached')
    expect(advice.plan.kcal).toBe(burn.maintenance)
    expect(await decide({ action: 'accept' })).toMatchObject({ verdict: 'reached', status: 'accepted' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses what it cannot decide on', async ({ app, query, eatsTooMuch, history }) => {
    await person()
    expect(await app.refusal(checkIns.save, { query, body: { action: 'accept' } })).toBe('not_ready')
    expect(await app.refusal(checkIns.save, { query, body: { action: 'later' } })).toBe('invalid_input')
    await eatsTooMuch()
    expect(await history()).toEqual([])
  })
})
