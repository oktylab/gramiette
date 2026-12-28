import { describe, expect, it } from 'vitest'
import { intakes } from '@/contracts/intakes'
import { rings } from '@/contracts/rings'
import { stack, type StackItem } from '@/contracts/stack'
import type { StackLine } from '@/contracts/stackLine'
import { supplements } from '@/contracts/supplements'
import { nutrientLine, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'

const TUESDAY = '2026-10-06'
const MONDAY = '2026-10-05'
const DAY_MS = 86_400_000
const TWICE_A_DAY = { times: ['08:00', '20:00'], days: [], servings: 1 }

describe('StackService', () => {
  const app = openApp()

  async function planned(schedule: { times: string[]; days: number[]; servings: number }): Promise<StackLine> {
    const { supplement } = await app.ask(supplements.save, { body: typedIn('D3', [nutrientLine('vitamin_d', 0.05)]) })
    return (await app.ask(stack.save, { body: { supplementId: supplement.id, schedule, favourite: true } })).item
  }

  async function dosesOn(date: string): Promise<StackItem['today'][]> {
    return (await app.ask(stack.list, { query: { date } })).items.map(({ today }) => today)
  }

  it('says which doses of the day are taken, and lets none be taken twice', async () => {
    const { supplementId } = await planned(TWICE_A_DAY)
    const dose = { supplementId, servings: 1, date: TUESDAY, scheduledTime: '08:00' }
    await app.ask(intakes.save, { body: dose })
    const morning = { time: '08:00', servings: 1, taken: true }
    const evening = { time: '20:00', servings: 1, taken: false }
    expect(await dosesOn(TUESDAY)).toEqual([{ doses: [morning, evening], intakeCount: 1 }])
    expect(await app.refusal(intakes.save, { body: dose })).toBe('already_taken')
  })

  it('a dose logged without its time is one of the planned, on Today as in the calendar', async () => {
    const { supplementId } = await planned(TWICE_A_DAY)
    await app.ask(intakes.save, { body: { supplementId, servings: 1, date: TUESDAY } })
    const [today] = await dosesOn(TUESDAY)
    expect(today?.doses.map(({ taken }) => taken)).toEqual([true, false])
  })

  it('goes by the days of the week', async () => {
    await planned({ times: ['08:00'], days: [1], servings: 1 })
    expect((await dosesOn(TUESDAY))[0]?.doses).toEqual([])
    expect((await dosesOn(MONDAY))[0]?.doses).toHaveLength(1)
  })

  it('needs the day: the engine only knows UTC', async () => {
    expect(await app.refusal(stack.list, {})).toBe('invalid_input')
    expect(await app.refusal(stack.list, { query: { date: 'today' } })).toBe('invalid_input')
  })

  it('leaves everything else as it is when one thing changes', async () => {
    const line = await planned(TWICE_A_DAY)
    const change = async (body: object): Promise<StackLine> =>
      (await app.ask(stack.update, { params: { id: line.id }, body })).item
    expect(await change({ countsTowardTotals: false })).toEqual({ ...line, countsTowardTotals: false })
    expect(await change({ active: false })).toEqual({ ...line, countsTowardTotals: false, active: false })
    expect(await change({ active: true })).toEqual({ ...line, countsTowardTotals: false })
    expect(await change({ favourite: false })).toEqual({ ...line, countsTowardTotals: false, favourite: false })
    expect(await change({}), 'a change of nothing').toEqual({ ...line, countsTowardTotals: false, favourite: false })
    expect(await change({ schedule: null })).toMatchObject({ schedule: null, countsTowardTotals: false })
  })

  it('takes a supplement off the stack, once', async () => {
    const { id } = await planned(TWICE_A_DAY)
    await app.ask(stack.remove, { params: { id } })
    expect(await dosesOn(TUESDAY)).toEqual([])
    expect(await app.refusal(stack.remove, { params: { id } })).toBe('not_found')
  })

  it('refuses what is not there', async () => {
    const id = crypto.randomUUID()
    expect(await app.refusal(stack.update, { params: { id }, body: { active: false } })).toBe('not_found')
    expect(await app.refusal(stack.save, { body: { supplementId: id } })).toBe('not_found')
  })

  it('fills the ring: doses taken of doses due, from the day it joined the stack', async () => {
    const today = new Date().toISOString().slice(0, 10)
    const yesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10)
    const { supplementId } = await planned(TWICE_A_DAY)
    await app.ask(intakes.save, { body: { supplementId, servings: 1, date: today, scheduledTime: '08:00' } })
    const { days } = await app.ask(rings.list, { query: { from: yesterday, to: today } })
    expect(days.map(({ targets }) => targets.supplements)).toEqual([undefined, 2])
    expect(days.at(1)?.values.supplements).toBe(1)
  })
})
