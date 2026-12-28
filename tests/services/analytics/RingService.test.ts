import { afterEach, describe, expect, it, vi } from 'vitest'
import { diaryEntries } from '@/contracts/diaryEntries'
import { type RingDay, rings } from '@/contracts/rings'
import { targets } from '@/contracts/targets'
import { openScope } from '@/entrypoints/api/database'
import { supplements } from '@/models/supplements'
import { userSupplements } from '@/models/userSupplements'
import { person } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

describe('the rings', () => {
  const app = openApp()
  afterEach(() => vi.unstubAllEnvs())

  async function planned(createdAt: string): Promise<void> {
    const userId = await person()
    const { db } = await openScope()
    const id = crypto.randomUUID()
    await db.insert(supplements).values({
      id,
      name: 'Creatine',
      source: 'user',
      sourceId: id,
      license: '',
      attribution: '',
      searchText: 'creatine',
    })
    const schedule = { times: ['08:00'], days: [], servings: 1 }
    await db.insert(userSupplements).values({ userId, supplementId: id, schedule, createdAt: new Date(createdAt) })
  }
  async function ate(date: string, nutrients: Record<string, number>): Promise<void> {
    const custom = { name: 'Meal', nutrients }
    await app.ask(diaryEntries.add, {
      body: { date, mealSlot: 'lunch', custom, amount: 1, unit: 'serving', sourceKind: 'custom' },
    })
  }

  const between = async (from: string, to: string): Promise<RingDay[]> =>
    (await app.ask(rings.list, { query: { from, to } })).days
  const daysWithADose = async (): Promise<string[]> => {
    const days = await between('2026-10-04', '2026-10-07')
    return days.filter(({ targets }) => targets.supplements).map(({ date }) => date)
  }

  it('have a dose due from the day of the phone on which the supplement was added', async () => {
    vi.stubEnv('TZ', 'Europe/Paris')
    await planned('2026-10-05T22:30:00Z')
    // it is 00:30 on the 6th in Paris
    expect(await daysWithADose()).toEqual(['2026-10-06', '2026-10-07'])
  })

  it('have one due on the day before, too, where the clock is behind UTC', async () => {
    vi.stubEnv('TZ', 'America/Montreal')
    await planned('2026-10-06T01:00:00Z')
    // it is 21:00 on the 5th in Montreal
    expect(await daysWithADose()).toEqual(['2026-10-05', '2026-10-06', '2026-10-07'])
  })

  it('fills them with what was eaten, against the targets of that day', async () => {
    const [first, second] = [
      { energy: 1900, protein: 110 },
      { energy: 2100, protein: 125 },
    ]
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-03', targets: first } })
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-05', targets: second } })
    await ate('2026-03-04', { energy: 640, protein: 31, carbohydrate: 70, fat: 22 })
    await ate('2026-03-04', { energy: 1010, protein: 54, carbohydrate: 95, fat: 41 })
    await ate('2026-03-05', { energy: 1220, protein: 66 })
    await ate('2026-03-05', { protein: 18 })

    // nothing was set yet on the 2nd: it is measured by what was set first
    const days = await between('2026-03-02', '2026-03-05')
    expect(days).toMatchObject([
      { date: '2026-03-02', logged: false, values: {}, targets: first },
      { date: '2026-03-03', logged: false, values: {}, targets: first },
      {
        date: '2026-03-04',
        logged: true,
        values: { energy: 1650, protein: 85, carbohydrate: 165, fat: 63 },
        partial: [],
        targets: first,
      },
      { date: '2026-03-05', logged: true, values: { energy: 1220, protein: 84 }, targets: second },
    ])
    // one of the two does not say its energy, so there was at least this much
    expect(days.at(-1)?.partial).toContain('energy')
  })
})
