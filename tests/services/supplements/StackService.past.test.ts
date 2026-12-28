import { eq } from 'drizzle-orm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { intakes } from '@/contracts/intakes'
import { rings } from '@/contracts/rings'
import { stack, type StackChange } from '@/contracts/stack'
import type { StackLine } from '@/contracts/stackLine'
import { supplements } from '@/contracts/supplements'
import type { SupplementSchedule } from '@/domain/supplements'
import { openScope } from '@/entrypoints/api/database'
import { userSupplements } from '@/models/userSupplements'
import { nutrientLine, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'

const ONCE = { times: ['08:00'], days: [], servings: 1 }
const TWICE = { times: ['08:00', '20:00'], days: [], servings: 1 }
const FOUR_DAYS = { from: '2026-10-05', to: '2026-10-08' }

describe('a plan that changes', () => {
  const app = openApp()
  afterEach(() => vi.useRealTimers())
  const itIs = (day: string): unknown => vi.useFakeTimers({ now: new Date(`${day}T12:00:00`), toFake: ['Date'] })

  // Once a day since the first of October.
  async function planned(schedule: SupplementSchedule = ONCE): Promise<StackLine> {
    const { supplement } = await app.ask(supplements.save, { body: typedIn('D3', [nutrientLine('vitamin_d', 0.05)]) })
    const { item } = await app.ask(stack.save, { body: { supplementId: supplement.id, schedule } })
    const { db } = await openScope()
    const createdAt = new Date('2026-10-01T12:00:00')
    await db.update(userSupplements).set({ createdAt }).where(eq(userSupplements.id, item.id))
    return { ...item, createdAt: createdAt.toISOString() }
  }
  const change = async ({ id }: StackLine, body: StackChange): Promise<StackLine> =>
    (await app.ask(stack.update, { params: { id }, body })).item
  // From the 5th to the 8th, 0 is a day with nothing due.
  const calendar = async (): Promise<number[]> =>
    (await app.ask(rings.list, { query: FOUR_DAYS })).days.map(({ targets }) => targets.supplements ?? 0)
  const today = async (date: string): Promise<number | undefined> =>
    (await app.ask(stack.list, { query: { date } })).items[0]?.today.doses.length

  it('leaves the days before as they were, in the calendar and on Today', async () => {
    const line = await planned()
    itIs('2026-10-07')
    await change(line, { schedule: TWICE })
    expect(await calendar()).toEqual([1, 1, 2, 2])
    expect([await today('2026-10-06'), await today('2026-10-07')]).toEqual([1, 2])
    itIs('2026-10-08')
    await change(line, { active: false })
    expect(await calendar()).toEqual([1, 1, 2, 0])
  })

  it('is one change a day, however often it is changed', async () => {
    const line = await planned()
    itIs('2026-10-07')
    await change(line, { schedule: TWICE })
    const { past } = await change(line, { active: false })
    expect(past).toEqual([{ until: '2026-10-06', schedule: ONCE, active: true }])
    expect(await calendar()).toEqual([1, 1, 0, 0])
  })

  it('is as it was after Undo', async () => {
    const line = await planned()
    itIs('2026-10-07')
    await change(line, { active: false })
    expect(await change(line, { active: true })).toEqual(line)
    expect(await calendar()).toEqual([1, 1, 1, 1])
  })

  it('does not change by a note, a favourite or not counting', async () => {
    const line = await planned()
    itIs('2026-10-07')
    expect((await change(line, { favourite: true, notes: 'with food', countsTowardTotals: false })).past).toEqual([])
  })

  it('keeps its past when it is saved again', async () => {
    const { supplementId } = await planned()
    itIs('2026-10-07')
    await app.ask(stack.save, { body: { supplementId, schedule: TWICE } })
    expect(await calendar()).toEqual([1, 1, 2, 2])
  })

  it('that is taken off leaves the doses in their days, and Undo brings it back with its past', async () => {
    const line = await planned()
    const { supplementId } = line
    const dose = { supplementId, servings: 1, date: '2026-10-05', scheduledTime: '08:00' }
    const { intake } = await app.ask(intakes.save, { body: dose })
    itIs('2026-10-07')
    const { past } = await change(line, { schedule: TWICE })
    await app.ask(stack.remove, { params: { id: line.id } })
    const { items } = await app.ask(intakes.list, { query: { from: '2026-10-05', to: '2026-10-05' } })
    expect(items).toMatchObject([{ id: intake.id, supplementId, scheduledTime: '08:00' }])
    expect(await calendar()).toEqual([0, 0, 0, 0])

    await app.ask(stack.restore, { body: { ...line, schedule: TWICE, past } })
    expect(await calendar()).toEqual([1, 1, 2, 2])
  })
})
