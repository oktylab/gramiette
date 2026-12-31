import { assert, describe, expect } from 'vitest'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import { energyToday, HEAVY_WORKER, heavyWorker, lived, person } from '../../../plugins/builders/pastWeeks'
import { TODAY } from '../../../plugins/clock'
import { it } from './CorrectionService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('correct, a target that stays', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves everything alone when nothing moves, or the change is no fact of the plan', async ({ app, correct }) => {
    const before = await heavyWorker(app)
    expect(await correct({ theme: 'dark', settings: { weekStart: 'sunday' } })).toBeNull()
    expect(await correct({ everyday: 'heavy' })).toBeNull()
    expect((await energyToday(app)).current).toEqual(before.current)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never writes over a target typed by hand, and offers the new number', async ({ app, save, correct }) => {
    const { current } = await heavyWorker(app)
    const typed = { ...current, energy: 2900 }
    await save(typed)
    const target = await correct({ everyday: 'sitting' })
    expect((await energyToday(app)).current).toEqual(typed)
    expect(target).toMatchObject({ isOwn: true, to: { targets: { energy: 2330 }, source: 'plan' } })
    assert(target, 'nothing to offer')
    await app.ask(targets.save, { params: { date: target.effectiveFrom }, body: target.to })
    expect(await energyToday(app)).toMatchObject({ current: { energy: 2330 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a target from before by its number: that of the plan is the app’s, any other the person’s', async ({
    app,
    save,
    correct,
  }) => {
    await heavyWorker(app, {}, 'manual')
    expect(await correct({ everyday: 'sitting' })).toMatchObject({ isOwn: false })
    await save({ energy: 2500, protein: 140, carbohydrate: 320, fat: 70 })
    expect(await correct({ everyday: 'heavy' })).toMatchObject({ isOwn: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays once the diary has shown the burn', async ({ app, save, correct }) => {
    await lived(await person(HEAVY_WORKER), { days: 90, burn: 2900, deficit: 0 })
    await save((await energyToday(app)).planned, 'plan')
    const { current } = await energyToday(app)
    expect(await correct({ everyday: 'sitting' })).toBeNull()
    expect((await energyToday(app)).current).toEqual(current)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows a number accepted at the check-in as its own', async ({ app, query }) => {
    await lived(await person(HEAVY_WORKER), { days: 60, burn: 2900, deficit: 0 })
    await app.ask(goals.add, {
      query,
      body: { kind: 'lose', pctPerWeek: -0.5, startedOn: addDays(TODAY, -59) },
    })
    await app.ask(checkIns.add, { query, body: { action: 'accept' } })
    expect((await app.ask(targets.get, { params: query })).history.at(-1)?.source).toBe('checkin')
  })
})
