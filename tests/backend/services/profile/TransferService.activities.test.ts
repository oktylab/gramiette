import { describe, expect } from 'vitest'
import { activities } from '@/shared/schemas/activity/activities'
import { it } from './TransferService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, a file with activities', () => {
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
    expect(item).toMatchObject({ startedAt: `${date}T09:55:00.000Z`, startMoved: -300, corrections: [took] })
    const { item: back } = await app.ask(activities.correct, { params, body: { corrections: [] } })
    expect(back).toMatchObject({ startedAt: `${date}T10:00:00.000Z`, startMoved: 0, corrections: [] })
  })
})
