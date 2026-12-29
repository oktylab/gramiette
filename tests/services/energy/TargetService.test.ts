import { describe, expect } from 'vitest'
import { history } from '@/contracts/history'
import { profile } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { it as base } from '../../plugins/it'

/** `save(effectiveFrom, set)`: the targets as they are kept, from that day on */
const it = base.extend('save', ({ app }) => async (effectiveFrom: string, set: MacroTargets) => {
  const { target } = await app.ask(targets.save, { body: { effectiveFrom, targets: set } })
  return target
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has none at first', async ({ app }) => {
    expect(await app.ask(targets.get, { query: { date: '2026-10-01' } })).toEqual({
      current: null,
      base: null,
      delta: 0,
      history: [],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps for an old day the targets it had, and uses the first ones for the days before', async ({ app, save }) => {
    const energyOn = async (date: string): Promise<number | undefined> =>
      (await app.ask(targets.get, { query: { date } })).base?.energy
    const first = await save('2026-10-01', { energy: 2400 })
    const second = await save('2026-10-10', { energy: 2200 })
    expect(await energyOn('2026-09-15')).toBe(2400)
    expect(await energyOn('2026-10-09')).toBe(2400)
    expect(await energyOn('2026-10-10')).toBe(2200)
    expect((await app.ask(targets.get, { query: { date: '2026-10-10' } })).history).toEqual([first, second])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<Record<string, string>>([{}, { date: 'today' }, { date: '2026-02-30' }])(
    'needs the day of the phone, not %j',
    async (query, { app }) => {
      // the engine knows only UTC: in Paris at 00:30 that is still yesterday, with yesterday's targets
      expect(await app.refusal(targets.get, { query })).toBe('invalid_input')
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, with an amount of its own for each weekday', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives each day the amount of its weekday, and what was set stays what it was', async ({ app, save }) => {
    const base = { energy: 2100, protein: 120, carbohydrate: 230, fat: 75 }
    await save('2026-11-02', base)
    const weekdayKcal = [300, -50, -50, -50, -50, -50, -50]
    await app.ask(profile.change, { body: { settings: { weekdayKcal } } })
    // 8 November 2026 was a Sunday: 300 kcal more are 75 g
    expect(await app.ask(targets.get, { query: { date: '2026-11-08' } })).toMatchObject({
      current: { ...base, energy: 2400, carbohydrate: 305 },
      base,
      delta: 300,
    })
    const { days } = await app.ask(history.get, { query: { from: '2026-11-02', to: '2026-11-08' } })
    expect(days.map((day) => day.targets?.energy)).toEqual([2050, 2050, 2050, 2050, 2050, 2050, 2400])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([[[300, -300]], [[0, 0, 0, 0, 0, 0, 1600]]])('refuses %j as a week', async ([weekdayKcal], { app }) => {
    expect(await app.refusal(profile.change, { body: { settings: { weekdayKcal } } })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { effectiveFrom: '2026-02-30', targets: {} },
    { effectiveFrom: '2026-10-01', targets: { energy: -1 } },
    { effectiveFrom: '2026-10-01', targets: { energy: 20001 } },
    { effectiveFrom: '2026-10-01' },
  ])('refuses %j', async (body, { app }) => {
    expect(await app.refusal(targets.save, { body })).toBe('invalid_input')
  })
})
