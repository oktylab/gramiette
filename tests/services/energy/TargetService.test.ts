import { describe, expect, it } from 'vitest'
import { targets } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { openApp } from '../../support/openApp'

describe('TargetService', () => {
  const app = openApp()
  const save = async (effectiveFrom: string, set: MacroTargets, replaceUntil?: string): Promise<unknown> =>
    (await app.ask(targets.save, { body: { effectiveFrom, targets: set, replaceUntil } })).target
  const energyOn = async (date: string): Promise<number | undefined> =>
    (await app.ask(targets.get, { query: { date } })).base?.energy

  it('has none at first', async () => {
    expect(await app.ask(targets.get, { query: { date: '2026-10-01' } })).toEqual({
      current: null,
      base: null,
      day: { training: null, delta: 0, swapped: false },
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

  it('puts targets that start in the past over the ones since, but not over the planned ones', async () => {
    await save('2026-10-01', { energy: 2400 })
    await save('2026-10-10', { energy: 2200 })
    await save('2026-10-15', { energy: 2100 })
    await save('2026-10-25', { energy: 2000 })
    await save('2026-10-05', { energy: 2500 }, '2026-10-15')
    expect(await energyOn('2026-10-04')).toBe(2400)
    expect(await energyOn('2026-10-20')).toBe(2500)
    expect(await energyOn('2026-10-25')).toBe(2000)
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
