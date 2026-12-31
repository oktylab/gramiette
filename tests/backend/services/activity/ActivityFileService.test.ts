import { describe, expect } from 'vitest'
import { z } from 'zod'
import { activities, type ActivityFileInput } from '@/shared/schemas/activity/activities'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { fixesOf } from '../../../plugins/builders/fixes'
import { it as base } from '../../../plugins/it/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('fromFile', ({ at, date, straight }): ActivityFileInput => {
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
describe('import', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps it like one of its own, with the whole of its line', async ({ app, fromFile }) => {
    const { id, startedAt, finishedAt } = fromFile
    const time = { id, startedAt, finishedAt }
    expect(await app.ask(activities.import, { body: fromFile })).toEqual({ item: time })
    const { item } = await app.ask(activities.get, { params: { id } })
    expect(item).toMatchObject({ id, startedAt, finishedAt, kind: 'foot', seconds: 500, fromApp: 'gpx' })
    expect(item.distanceM).toBeCloseTo(700, -1)
    expect(await app.ask(activities.times, {})).toEqual({ items: [time] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is what the file calls it, whatever its speed', async ({ app, fromFile }) => {
    await app.ask(activities.import, { body: { ...fromFile, kind: 'bike' } })
    expect((await app.ask(activities.get, { params: { id: fromFile.id } })).item.kind).toBe('bike')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps one that went further than anybody goes, with every place of it', async ({ app, fromFile }) => {
    const fixes = { ...fixesOf(400, (t) => ({ north: 3000 * t })), line: 'satellites' } as const
    const { item: time } = await app.ask(activities.import, { body: { ...fromFile, fixes } })
    const { items } = await app.ask(activities.times, {})
    expect(items).toEqual([time])
    const { text } = await app.file(dataFiles.export, {})
    const Kept = z.object({ activities: z.tuple([z.object({ data: z.object({ distanceM: z.number() }) })]) })
    expect(Kept.parse(JSON.parse(text)).activities[0].data.distanceM).toBeCloseTo(1_197_000, -3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds none twice, and none in which nobody moved', async ({ app, fromFile, straight }) => {
    await app.ask(activities.import, { body: fromFile })
    expect(await app.ask(activities.import, { body: fromFile })).toEqual({ item: null })
    const id = '0b0e7a52-6a0c-4a35-8a53-5f3f0f6f7a11'
    const still = { ...fromFile, id, fixes: straight(0) }
    expect(await app.ask(activities.import, { body: still })).toEqual({ item: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the one that goes on alone', async ({ app, fromFile, start }) => {
    const item = await start(30)
    expect(await app.ask(activities.import, { body: fromFile })).toMatchObject({ item: { id: fromFile.id } })
    expect(await app.ask(activities.going, {})).toEqual({ item })
  })
})
