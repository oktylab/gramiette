import { describe, expect, vi } from 'vitest'
import { type GoalInput, goals } from '@/shared/schemas/energy/goals'
import { readings } from '@/shared/schemas/body/readings'
import { addDays } from '@/shared/utils/days'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('today', () => {
    vi.setSystemTime('2027-02-10')
    return '2027-02-10'
  })
  .extend('save', ({ app, today }) => async (body: GoalInput) => {
    const { item } = await app.ask(goals.add, { query: { date: today }, body })
    return item
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no goal at first', async ({ app }) => {
    expect(await app.ask(goals.list, {})).toEqual({ items: [], current: null })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts the next goal when the direction changes, with the weight of that day', async ({ app, today, save }) => {
    await app.ask(readings.add, { body: { date: addDays(today, -3), kind: 'weight', value: 82 } })
    const lose = await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, startedOn: addDays(today, -40) })
    expect(lose).toMatchObject({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, taper: true, startKg: null })

    const hold = await save({ kind: 'maintain', pctPerWeek: 0 })
    expect(hold).toMatchObject({ kind: 'maintain', startedOn: today, startKg: 82, endedOn: null })
    expect(await app.ask(goals.list, {})).toEqual({ items: [hold, { ...lose, endedOn: today }], current: hold })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes the goal that runs when the direction stays, and only what was sent', async ({ app, save }) => {
    const before = await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76, taper: false })
    const after = await save({ kind: 'lose', pctPerWeek: -0.7 })

    expect(after).toEqual({ ...before, pctPerWeek: -0.7 })
    expect((await app.ask(goals.list, {})).items).toEqual([after])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a goal weight away when null is sent', async ({ save }) => {
    await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: 76 })
    expect(await save({ kind: 'lose', pctPerWeek: -0.5, targetKg: null })).toMatchObject({ targetKg: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets a goal that was changed on the day it began', async ({ app, save }) => {
    await save({ kind: 'lose', pctPerWeek: -0.5 })
    const gain = await save({ kind: 'gain', pctPerWeek: 0.15 })
    expect(await app.ask(goals.list, {})).toEqual({ items: [gain], current: gain })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no pace when holding, whatever was sent', async ({ save }) => {
    expect(await save({ kind: 'maintain', pctPerWeek: -0.5 })).toMatchObject({ pctPerWeek: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { kind: 'lose', pctPerWeek: -1 },
    { kind: 'lose', pctPerWeek: -0.1 },
    { kind: 'recomp', pctPerWeek: -0.4 },
    { kind: 'recomp', pctPerWeek: -0.05 },
    { kind: 'gain', pctPerWeek: 0.05 },
    { kind: 'gain', pctPerWeek: 0.5 },
  ] as const)('takes $kind at $pctPerWeek % a week', async (goal, { save }) => {
    expect(await save(goal)).toMatchObject(goal)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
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
  ])('refuses %j', async (body, { app }) => {
    expect(await app.refusal(goals.add, { body })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add, a pace of the person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  const it = base
    .extend('query', { date: '2026-12-07' })
    .extend('losing', { kind: 'lose', pctPerWeek: -0.5, targetKg: 70 } as const)
    .extend('save', ({ app, query, losing }) => async (more: Partial<GoalInput>) => {
      const { item } = await app.ask(goals.add, { query, body: { ...losing, ...more } })
      return item
    })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a weight a week, a day to be there or an energy, and the last one counts', async ({ save }) => {
    expect(await save({ kgPerWeek: -0.4 })).toMatchObject({ kgPerWeek: -0.4, reachOn: null, kcalPerDay: null })
    expect(await save({ kgPerWeek: -0.7, reachOn: '2027-04-01' })).toMatchObject({
      kgPerWeek: -0.7,
      reachOn: '2027-04-01',
      kcalPerDay: null,
    })
    expect(await save({ kcalPerDay: 1750 })).toMatchObject({ kgPerWeek: null, reachOn: null, kcalPerDay: 1750 })
    expect(await save({ pace: 'easy', pctPerWeek: -0.25 })).toMatchObject({
      pace: 'easy',
      kgPerWeek: null,
      reachOn: null,
      kcalPerDay: null,
    })
    expect(await save({})).toMatchObject({ pace: null, kgPerWeek: null, reachOn: null, kcalPerDay: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [{ kgPerWeek: 0.4 }, 'it goes up in a goal that goes down'],
    [{ kgPerWeek: -0.4, kcalPerDay: 1750 }, 'it is two at once'],
    [{ kcalPerDay: 799 }, 'it is less than anybody should eat'],
    [{ reachOn: '2027-04-01' }, 'a day alone says no pace'],
    [{ reachOn: '2027-04-01', kgPerWeek: -0.4, targetKg: null }, 'there is nothing to reach on that day'],
    [{ pace: 'slow' }, 'nobody knows that word'],
  ] as const)('is refused as %j: %s', async ([more], { app, query, losing }) => {
    expect(await app.refusal(goals.add, { query, body: { ...losing, ...more } })).toBe('invalid_input')
  })
})
