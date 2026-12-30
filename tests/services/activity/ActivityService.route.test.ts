import { describe, expect } from 'vitest'
import { activities } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import { fixesOf } from '../../plugins/builders/fixes'
import { it } from '../../plugins/it/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('finish', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('measures it from its places, and lists it without its line', async ({ app, date, walked }) => {
    await app.ask(readings.save, { body: { date: '2026-11-01', kind: 'weight', value: 80 } })
    const done = await walked()
    // 500 seconds with 1.4 m each, less a step at either end
    expect(done.distanceM).toBeGreaterThan(690)
    expect(done.distanceM).toBeLessThanOrEqual(701)
    expect(done.seconds).toBeGreaterThan(490)
    expect(done.climbM).toBe(0)
    // 4.604 W less 1.162 of rest, × 80 kg × 500 s ÷ 4184 = 32.9
    expect(done.kcal).toBeGreaterThanOrEqual(32)
    expect(done.kcal).toBeLessThanOrEqual(33)

    const { track, fixes: _fixes, corrections: _corrections, startMoved: _start, endMoved: _end, ...line } = done
    expect(track.t.length).toBeGreaterThan(50)
    expect(await app.ask(activities.list, { query: { from: date, to: date } })).toEqual({ items: [line] })
    expect(await app.ask(activities.get, { params: { id: done.id } })).toEqual({ item: done })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('climbs by the ground of the map, and keeps it with the places', async ({ app, at, start, finish }) => {
    const { id } = await start()
    // 25 m up, while satellites jump 40 m up and down
    const fixes = fixesOf(501, (t) => ({ north: 1.4 * t, h: 100 + (t % 40), ground: 200 + t / 20 }))
    const done = await finish(id, at(9), fixes)
    expect(done?.climbM).toBeGreaterThanOrEqual(22)
    expect(done?.climbM).toBeLessThanOrEqual(27)
    expect((await app.ask(activities.get, { params: { id } })).item.fixes?.ground).toEqual(fixes.ground)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['somebody whose places were never known', 0],
    ['somebody who stayed in one place', 600],
  ] as const)('keeps nothing of %s', async ([, places], { app, at, start, finish }) => {
    const { id } = await start()
    expect(
      await finish(
        id,
        at(30),
        fixesOf(places, () => ({ north: 0 })),
      ),
    ).toBeNull()
    expect(await app.ask(activities.going, {})).toEqual({ item: null })
    expect(await app.refusal(activities.get, { params: { id } })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a walk', 'foot', 1.4],
    ['a run', 'foot', 3],
    ['a ride', 'bike', 6],
  ] as const)('sees %s by its speed', async ([, kind, speed], { at, straight, start, finish }) => {
    const { id } = await start()
    expect(await finish(id, at(10), straight(600, speed))).toMatchObject({ kind })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('putBack', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings back what was deleted', async ({ app, walked }) => {
    const { kcal, ...before } = await walked()
    await app.ask(activities.remove, { params: { id: before.id } })
    await app.ask(activities.putBack, { body: before })
    expect(await app.ask(activities.get, { params: { id: before.id } })).toEqual({ item: { ...before, kcal } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a kind nobody knows, and what is no JSON', async ({ app, walked }) => {
    const { kcal: _kcal, ...walk } = await walked()
    expect(await app.refusal(activities.putBack, { body: { ...walk, kind: 'swim' } })).toBe('invalid_input')
    expect(await app.refusal(activities.putBack, {})).toBe('invalid_json')
  })
})
