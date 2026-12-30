import { describe, expect } from 'vitest'
import { activities, type ActivityFromFile } from '@/contracts/activities'
import { it as base } from '../../plugins/it/activity'

/** `fromFile`: 500 seconds of a file, with 1.4 m each */
const it = base.extend('fromFile', ({ at, date, straight }): ActivityFromFile => {
  const id = '6f1c2b9e-3a54-4d2f-9f0e-1b7a5c8d2e10'
  return {
    id,
    date,
    startedAt: at(0),
    finishedAt: at(9),
    kind: null,
    fromApp: 'gpx',
    fixes: { ...straight(500), line: 'satellites' },
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('takeIn', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps it like one of its own, with the whole of its line', async ({ app, fromFile }) => {
    expect(await app.ask(activities.takeIn, { body: fromFile })).toEqual({ isAdded: true })
    const { id, startedAt, finishedAt } = fromFile
    const { item } = await app.ask(activities.get, { params: { id } })
    expect(item).toMatchObject({ id, startedAt, finishedAt, kind: 'foot', seconds: 500, fromApp: 'gpx' })
    expect(item.distanceM).toBeCloseTo(700, -1)
    expect(await app.ask(activities.times, {})).toEqual({ items: [{ id, startedAt, finishedAt }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is what the file calls it, whatever its speed', async ({ app, fromFile }) => {
    await app.ask(activities.takeIn, { body: { ...fromFile, kind: 'bike' } })
    expect((await app.ask(activities.get, { params: { id: fromFile.id } })).item.kind).toBe('bike')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds none twice, and none in which nobody moved', async ({ app, fromFile, straight }) => {
    await app.ask(activities.takeIn, { body: fromFile })
    expect(await app.ask(activities.takeIn, { body: fromFile })).toEqual({ isAdded: false })
    const id = '0b0e7a52-6a0c-4a35-8a53-5f3f0f6f7a11'
    const still = { ...fromFile, id, fixes: straight(0) }
    expect(await app.ask(activities.takeIn, { body: still })).toEqual({ isAdded: false })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the one that goes on alone', async ({ app, fromFile, start }) => {
    const item = await start(30)
    expect(await app.ask(activities.takeIn, { body: fromFile })).toEqual({ isAdded: true })
    expect(await app.ask(activities.going, {})).toEqual({ item })
  })
})
