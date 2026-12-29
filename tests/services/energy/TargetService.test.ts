import { describe, expect, it } from 'vitest'
import { history } from '@/contracts/history'
import { profile } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { openApp } from '../../support/openApp'

describe('TargetService', () => {
  const app = openApp()
  const save = async (effectiveFrom: string, set: MacroTargets): Promise<unknown> =>
    (await app.ask(targets.save, { body: { effectiveFrom, targets: set } })).target
  const energyOn = async (date: string): Promise<number | undefined> =>
    (await app.ask(targets.get, { query: { date } })).base?.energy

  it('has none at first', async () => {
    expect(await app.ask(targets.get, { query: { date: '2026-10-01' } })).toEqual({
      current: null,
      base: null,
      delta: 0,
      history: [],
    })
  })

  it('keeps for an old day the targets it had, and uses the first ones for the days before', async () => {
    const first = await save('2026-10-01', { energy: 2400 })
    const second = await save('2026-10-10', { energy: 2200 })
    expect(await energyOn('2026-09-15')).toBe(2400)
    expect(await energyOn('2026-10-09')).toBe(2400)
    expect(await energyOn('2026-10-10')).toBe(2200)
    expect((await app.ask(targets.get, { query: { date: '2026-10-10' } })).history).toEqual([first, second])
  })

  it('gives each day the amount of its weekday, and what was set stays what it was', async () => {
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

  it.each([[[300, -300]], [[0, 0, 0, 0, 0, 0, 1600]]])('refuses %j as a week', async (weekdayKcal) => {
    expect(await app.refusal(profile.change, { body: { settings: { weekdayKcal } } })).toBe('invalid_input')
  })

  it.each<Record<string, string>>([{}, { date: 'today' }, { date: '2026-02-30' }])(
    'needs the day of the phone, not %j',
    async (query) => {
      // the engine knows only UTC: in Paris at 00:30 that is still yesterday, with yesterday's targets
      expect(await app.refusal(targets.get, { query })).toBe('invalid_input')
    },
  )

  it.each([
    { effectiveFrom: '2026-02-30', targets: {} },
    { effectiveFrom: '2026-10-01', targets: { energy: -1 } },
    { effectiveFrom: '2026-10-01', targets: { energy: 20001 } },
    { effectiveFrom: '2026-10-01' },
  ])('refuses %j', async (body) => {
    expect(await app.refusal(targets.save, { body })).toBe('invalid_input')
  })
})
