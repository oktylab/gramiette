import { describe, expect } from 'vitest'
import { z } from 'zod'
import { activities } from '@/contracts/activities'
import { it } from './TransferService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, a file with activities', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of 2.0.0, whose walks, runs and rides are on foot or by bike now', async ({ app, date, file, takeIn }) => {
    const [walk] = z.array(z.looseObject({ kind: z.string() })).parse(file.activities)
    const { stretches: _stretches, startMoved: _start, endMoved: _end, ...known } = { ...walk }
    const olderKinds = ['walk', 'run', 'cycle'].map((kind, i) => ({
      ...known,
      id: `00000000-0000-4000-8000-00000000000${i}`,
      startedAt: `${date}T1${i}:00:00.000Z`,
      kind,
      bySlope: [840],
    }))
    await takeIn({ ...file, activities: olderKinds })
    const { items } = await app.ask(activities.list, { query: { from: date, to: date } })
    expect(items.map(({ kind }) => kind)).toEqual(['bike', 'foot', 'foot'])
    // 840 m at 1.4 m/s by 63.4 kg: 3.442 W x 600 s / 4184 = 31.3 kcal, less a step at either end
    expect(items[1]?.kcal).toBeGreaterThanOrEqual(30)
    expect(items[1]?.kcal).toBeLessThanOrEqual(32)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a time that was put right, and the way back to the clock of the phone', async ({
    app,
    date,
    granola: _granola,
    exported,
    takeIn,
  }) => {
    const { items } = await app.ask(activities.list, { query: { from: date, to: date } })
    const params = { id: items[0]?.id ?? '' }
    const took = { from: 0, to: 599, is: 'took', seconds: 899, moves: 'before', sure: true } as const
    await app.ask(activities.correct, { params, body: { corrections: [took] } })
    await takeIn(await exported())
    const { item } = await app.ask(activities.get, { params })
    // 300 seconds longer than the 599 on the phone
    expect(item).toMatchObject({ startedAt: `${date}T09:55:00.000Z`, startMoved: -300, corrections: [took] })
    const { item: back } = await app.ask(activities.correct, { params, body: { corrections: [] } })
    expect(back).toMatchObject({ startedAt: `${date}T10:00:00.000Z`, startMoved: 0, corrections: [] })
  })
})
