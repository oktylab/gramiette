import { describe, expect } from 'vitest'
import { activities, type ActivityFileInput } from '@/shared/schemas/activity/activities'
import { readings } from '@/shared/schemas/body/readings'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { z } from 'zod'
import { fixesOf } from '../../plugins/builders/fixes'
import { it as base } from '../../plugins/it/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('idsIn', ({ app }) => async (from: string, to: string): Promise<string[]> => {
    return (await app.ask(activities.list, { query: { from, to } })).items.map(({ id }) => id)
  })
  .extend('fromFile', ({ at, date, straight }): ActivityFileInput => {
    const id = '6f1c2b9e-3a54-4d2f-9f0e-1b7a5c8d2e10'
    const fixes = { ...straight(500), line: 'satellites' as const }
    return { id, date, startedAt: at(0), finishedAt: at(9), kind: null, fromApp: 'gpx', fixes, own: {} }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is finished', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is measured from its places, listed without its line, and comes back whole when it was deleted', async ({
    app,
    date,
    walked,
  }) => {
    await app.ask(readings.add, { body: { date: '2026-11-01', kind: 'weight', value: 80 } })
    const done = await walked()
    expect(done).toMatchObject({ kind: 'foot', climbM: 0, fromApp: null, corrections: [] })
    expect(done.distanceM).toBeGreaterThan(690)
    expect(done.distanceM).toBeLessThanOrEqual(701)
    expect(done.seconds).toBeGreaterThan(490)
    expect(done.kcal).toBeGreaterThanOrEqual(32)
    expect(done.kcal).toBeLessThanOrEqual(33)
    const {
      track,
      fixes: _fixes,
      corrections: _corrections,
      startMoved: _start,
      endMoved: _end,
      readFrom: _from,
      ...line
    } = done
    expect(track.t.length).toBeGreaterThan(50)
    expect(await app.ask(activities.list, { query: { from: date, to: date } })).toEqual({ items: [line] })

    const params = { id: done.id }
    await app.ask(activities.remove, { params })
    expect(await app.refusal(activities.get, { params })).toBe('not_found')
    expect(await app.refusal(activities.remove, { params })).toBe('not_found')
    const { kcal, ...before } = done
    expect(await app.refusal(activities.restore, { body: { ...before, kind: 'swim' } })).toBe('invalid_input')
    await app.ask(activities.restore, { body: before })
    expect(await app.ask(activities.get, { params })).toEqual({ item: { ...before, kcal } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is on foot or by bike as its speed says, until the person says it', async ({
    app,
    at,
    straight,
    start,
    finish,
  }) => {
    await app.ask(readings.add, { body: { date: '2026-11-01', kind: 'weight', value: 80 } })
    for (const [kind, speed] of [
      ['foot', 1.4],
      ['foot', 3],
      ['bike', 6],
    ] as const) {
      const { id } = await start()
      expect.soft(await finish(id, at(10), straight(600, speed)), `${speed} m/s`).toMatchObject({ kind })
      await app.ask(activities.remove, { params: { id } })
    }
    const { id } = await start()
    const walk = await finish(id, at(10), straight(600))
    const { item } = await app.ask(activities.change, { params: { id }, body: { kind: 'bike' } })
    expect({ ...item, kcal: 0 }).toEqual({ ...walk, kind: 'bike', kcal: 0 })
    expect(item.kcal, 'counted anew').toBeLessThan((walk?.kcal ?? 0) / 2)
    const stopped = { corrections: [{ from: 100, to: 200, is: 'stop' as const }] }
    const { item: corrected } = await app.ask(activities.correct, { params: { id }, body: stopped })
    expect(corrected.kind, 'a correction does not say it again').toBe('bike')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not kept of somebody who never moved, or whose places were never known', async ({
    app,
    at,
    start,
    finish,
  }) => {
    for (const places of [0, 600]) {
      const { id } = await start()
      const fixes = fixesOf(places, () => ({ north: 0 }))
      expect.soft(await finish(id, at(30), fixes), `${places} places`).toBeNull()
      expect.soft(await app.ask(activities.going, {}), `${places} places`).toEqual({ item: null })
      expect.soft(await app.refusal(activities.get, { params: { id } }), `${places} places`).toBe('not_found')
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is listed with those of its days, the newest first', async ({ app, at, straight, start, finish, idsIn }) => {
    const first = await start()
    await finish(first.id, at(10), straight(500))
    const second = await start(20)
    await finish(second.id, at(30), straight(500))
    await start(40)
    expect(await idsIn('2026-11-02', '2026-11-02')).toEqual([second.id, first.id])
    expect(await idsIn('2026-11-03', '2026-11-30')).toEqual([])
    const query = { from: '2026-11-30', to: '2026-11-01' }
    expect(await app.refusal(activities.list, { query })).toBe('invalid_range')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way from the file of another app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept once, like one of their own, beside the one that goes on', async ({ app, fromFile, straight, start }) => {
    const going = await start(30)
    const { id, startedAt, finishedAt } = fromFile
    const time = { id, startedAt, finishedAt }
    expect(await app.ask(activities.import, { body: fromFile })).toEqual({ item: time })
    const { item } = await app.ask(activities.get, { params: { id } })
    expect(item).toMatchObject({ id, startedAt, finishedAt, kind: 'foot', seconds: 500, fromApp: 'gpx' })
    expect(item.distanceM).toBeCloseTo(700, -1)
    expect(await app.ask(activities.times, {})).toEqual({ items: [time] })
    expect(await app.ask(activities.going, {})).toEqual({ item: going })

    expect(await app.ask(activities.import, { body: fromFile }), 'twice').toEqual({ item: null })
    const other = { ...fromFile, id: '0b0e7a52-6a0c-4a35-8a53-5f3f0f6f7a11' }
    const still = await app.ask(activities.import, { body: { ...other, fixes: straight(0) } })
    expect(still, 'nobody moved').toEqual({ item: null })
    await app.ask(activities.import, { body: { ...other, kind: 'bike' } })
    const ride = await app.ask(activities.get, { params: { id: other.id } })
    expect(ride.item.kind, 'what the file calls it, whatever its speed').toBe('bike')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept with every place of it, also when it went further than anybody goes', async ({ app, fromFile }) => {
    const fixes = { ...fixesOf(400, (t) => ({ north: 3000 * t })), line: 'satellites' } as const
    const { item: time } = await app.ask(activities.import, { body: { ...fromFile, fixes } })
    const { items } = await app.ask(activities.times, {})
    expect(items).toEqual([time])
    const { text } = await app.file(dataFiles.export, {})
    const Kept = z.object({ activities: z.tuple([z.object({ data: z.object({ distanceM: z.number() }) })]) })
    expect(Kept.parse(JSON.parse(text)).activities[0].data.distanceM).toBeCloseTo(1_197_000, -3)
  })
})
