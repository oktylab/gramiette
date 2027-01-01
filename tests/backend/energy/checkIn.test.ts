import { describe, expect } from 'vitest'
import { type CheckIn, type CheckInInput, checkIns } from '@/shared/schemas/energy/checkIns'
import { type DayTargets, targets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import { goals } from '@/shared/schemas/energy/goals'
import { energyToday, lived, person } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('query', { date: TODAY })
  .extend('set', { energy: 2500, protein: 150, carbohydrate: 280, fat: 80 })
  .extend('eatsTooMuch', ({ app, query, set }) => async (goal: { targetKg?: number } = {}): Promise<void> => {
    await lived(await person(), { days: 60, burn: 2500, deficit: 0 })
    await app.ask(targets.save, { params: { date: addDays(TODAY, -200) }, body: { targets: set } })
    const body = { kind: 'lose', pctPerWeek: -0.6, startedOn: addDays(TODAY, -59), ...goal } as const
    await app.ask(goals.add, { query, body })
  })
  .extend('decide', ({ app, query }) => async (action: CheckInInput['action']): Promise<CheckIn> => {
    return (await app.ask(checkIns.add, { query, body: { action } })).item
  })
  .extend(
    'decided',
    ({ app }) =>
      async (): Promise<CheckIn[]> =>
        (await app.ask(checkIns.list, {})).items,
  )
  .extend(
    'targetsNow',
    ({ app, query }) =>
      (): Promise<DayTargets> =>
        app.ask(targets.get, { params: query }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a check-in', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes the targets when it is accepted, once a day, and leaves them when it is skipped', async ({
    app,
    query,
    set,
    eatsTooMuch,
    decide,
    decided,
    targetsNow,
  }) => {
    await eatsTooMuch()
    const { proposed, due, advice, burn } = await energyToday(app)
    expect([due, advice.verdict]).toEqual([true, 'eatLess'])
    const skipped = await decide('skip')
    expect(skipped).toMatchObject({ status: 'skipped', proposed, applied: null })
    expect((await targetsNow()).base).toEqual(set)

    const accepted = await decide('accept')
    expect(accepted).toMatchObject({
      date: TODAY,
      status: 'accepted',
      verdict: 'eatLess',
      modelVersion: 4,
      expenditure: burn.kcal,
      previous: set,
      proposed,
      applied: proposed,
    })
    expect(await decided(), 'in the place of the one that was skipped').toEqual([accepted])
    const after = await targetsNow()
    expect(after.base).toEqual(proposed)
    expect(after.history.at(-1)).toMatchObject({ source: 'checkin', effectiveFrom: TODAY })
    expect(await energyToday(app)).toMatchObject({ due: false, last: accepted })

    const again = await app.refusal(checkIns.add, { query, body: { action: 'accept' } })
    expect(again, 'each is a step, and two would be twice as far').toBe('already_checked_in')
    expect(await targetsNow()).toEqual(after)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('proposes to hold once the goal weight is there', async ({ app, eatsTooMuch, decide }) => {
    await eatsTooMuch({ targetKg: 85 })
    const { pace, advice, burn } = await energyToday(app)
    expect(pace).toMatchObject({ reached: true, kgPerWeek: 0 })
    expect(advice).toMatchObject({ verdict: 'reached', plan: { kcal: burn.maintenance } })
    expect(await decide('accept')).toMatchObject({ verdict: 'reached', status: 'accepted' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused before anything is known, and keeps nothing of it', async ({ app, query, decided }) => {
    await person()
    expect(await app.refusal(checkIns.add, { query, body: { action: 'accept' } })).toBe('not_ready')
    expect(await app.refusal(checkIns.add, { query, body: { action: 'later' } })).toBe('invalid_input')
    expect(await decided()).toEqual([])
  })
})
