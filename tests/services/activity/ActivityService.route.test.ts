import { describe, expect } from 'vitest'
import { activities } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import { fixesOf } from '../../plugins/builders/fixes'
import { it } from './ActivityService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('finish, of a route', () => {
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
    // 2.5 J × 700 m × 80 kg ÷ 4184 = 33.5
    expect(done.kcal).toBeGreaterThanOrEqual(33)
    expect(done.kcal).toBeLessThanOrEqual(34)

    const { track, ...line } = done
    expect(track?.t.length).toBeGreaterThan(50)
    expect(await app.ask(activities.list, { query: { from: date, to: date } })).toEqual({ items: [line] })
    expect(await app.ask(activities.get, { params: { id: done.id } })).toEqual({ item: done })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['whose places were never known', 0, null],
    ['with one place, and the place', 1, { lat: [expect.any(Number)] }],
  ] as const)('keeps the time of a walk %s', async ([, places, track], { at, start, finish }) => {
    const { id } = await start('walk')
    const fixes = fixesOf(places, () => ({ north: 0 }))
    expect(await finish(id, { at: at(30), fixes })).toMatchObject({ seconds: 1800, distanceM: null, track })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('cut', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the start off, and putting it back gives the whole', async ({ app, walked }) => {
    const whole = await walked()
    const { kcal: _kcal, ...before } = whole
    const { item: cut } = await app.ask(activities.cut, { params: { id: whole.id }, body: { from: 250, to: 600 } })
    // half of it, less a step
    expect(cut.distanceM).toBeGreaterThan(335)
    expect(cut.distanceM).toBeLessThan(351)
    expect(Date.parse(cut.startedAt) - Date.parse(whole.startedAt)).toBeGreaterThanOrEqual(250_000)
    expect(await app.ask(activities.putBack, { body: before })).toEqual({ item: whole })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses when nothing would be left, or there is no route', async ({ app, at, walked, start, finish }) => {
    const { id } = await walked()
    const after = { params: { id }, body: { from: 5000, to: 6000 } }
    expect(await app.refusal(activities.cut, after)).toBe('nothing_done')
    const gym = await start('gym', 10)
    await finish(gym.id, { at: at(20) })
    const body = { from: 0, to: 60 }
    expect(await app.refusal(activities.cut, { params: { id: gym.id }, body })).toBe('nothing_done')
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
    expect(await app.ask(activities.putBack, { body: before })).toEqual({ item: { ...before, kcal } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses one that goes on while another does', async ({ app, start }) => {
    const { kcal: _kcal, ...gym } = await start('gym')
    await app.ask(activities.remove, { params: { id: gym.id } })
    await start('walk', 1)
    expect(await app.refusal(activities.putBack, { body: gym })).toBe('activity_going')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses the way of another kind, and what is no JSON', async ({ app, start }) => {
    const { kcal: _kcal, ...gym } = await start('gym')
    expect(await app.refusal(activities.putBack, { body: { ...gym, kind: 'swim' } })).toBe('invalid_input')
    expect(await app.refusal(activities.putBack, {})).toBe('invalid_json')
  })
})
