import { describe, expect, it } from 'vitest'
import { readings } from '@/contracts/readings'
import { goals, type GoalInput } from '@/contracts/goals'
import { addDays } from '@/domain/days'
import { openApp } from '../../support/openApp'

const TODAY = new Date().toISOString().slice(0, 10)

describe('GoalService', () => {
  const app = openApp()
  const save = async (body: GoalInput): Promise<Record<string, unknown>> =>
    (await app.ask(goals.save, { query: { date: TODAY }, body })).current

  it('has no goal at first', async () => {
    expect(await app.ask(goals.list, {})).toEqual({ current: null, history: [] })
  })

  it('starts the next goal when the direction changes, with the weight of that day', async () => {
    await app.ask(readings.save, { body: { date: addDays(TODAY, -3), kind: 'weight', value: 82 } })
    const lose = await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, startedOn: addDays(TODAY, -40) })
    expect(lose).toMatchObject({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, taper: true, startKg: null })

    const hold = await save({ kind: 'maintain', pctPerWeek: 0 })
    expect(hold).toMatchObject({ kind: 'maintain', startedOn: TODAY, startKg: 82, endedOn: null })
    expect(await app.ask(goals.list, {})).toEqual({ current: hold, history: [hold, { ...lose, endedOn: TODAY }] })
  })

  it('changes the goal that runs when the direction stays, and only what was sent', async () => {
    const before = await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, taper: false })
    const after = await save({ kind: 'lose', pctPerWeek: -0.7 })

    expect(after).toEqual({ ...before, pctPerWeek: -0.7 })
    expect((await app.ask(goals.list, {})).history).toEqual([after])
  })

  it('takes a goal weight away when null is sent', async () => {
    await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76 })
    expect(await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: null })).toMatchObject({ targetKg: null })
  })

  it('forgets a goal that was changed on the day it began', async () => {
    await save({ kind: 'lose', pctPerWeek: -0.5 })
    const gain = await save({ kind: 'gain', pctPerWeek: 0.15 })
    expect(await app.ask(goals.list, {})).toEqual({ current: gain, history: [gain] })
  })

  it('has no pace when holding, whatever was sent', async () => {
    expect(await save({ kind: 'maintain', pctPerWeek: -0.5 })).toMatchObject({ pctPerWeek: 0 })
  })

  it.each([
    { kind: 'lose', pctPerWeek: -1 },
    { kind: 'lose', pctPerWeek: -0.1 },
    { kind: 'recomp', pctPerWeek: -0.4 },
    { kind: 'recomp', pctPerWeek: -0.05 },
    { kind: 'gain', pctPerWeek: 0.05 },
    { kind: 'gain', pctPerWeek: 0.5 },
  ] as const)('takes $kind at $pctPerWeek % a week', async (goal) => {
    expect(await save(goal)).toMatchObject(goal)
  })

  it.each([
    { kind: 'lose', pctPerWeek: 0.5 },
    { kind: 'lose', pctPerWeek: 0 },
    { kind: 'lose', pctPerWeek: -1.01 },
    { kind: 'lose', pctPerWeek: -1.2 },
    { kind: 'recomp', pctPerWeek: -0.41 },
    { kind: 'recomp', pctPerWeek: -0.5 },
    { kind: 'gain', pctPerWeek: 0.51 },
    { kind: 'gain', pctPerWeek: 0.6 },
    { kind: 'lose', pctPerWeek: -0.5, targetKg: 24.9 },
    { kind: 'lose', pctPerWeek: -0.5, targetKg: 400.1 },
    { kind: 'lose', pctPerWeek: -0.5, startedOn: '2026-02-30' },
    { kind: 'lose', pctPerWeek: -0.5, speed: 'fast' },
  ])('refuses %j', async (body) => {
    expect(await app.refusal(goals.save, { body })).toBe('invalid_input')
  })
})
