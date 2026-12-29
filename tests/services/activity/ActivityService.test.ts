import { describe, expect, it } from 'vitest'
import { activities, type Activity } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import type { ActivityDetail, ActivityKind } from '@/domain/activity'
import { fixesOf } from '../../builders/fixes'
import { openApp } from '../../support/openApp'

const DAY = '2026-11-02'
const NOVEMBER = { from: '2026-11-01', to: '2026-11-30' }
const NOBODY = '00000000-0000-4000-8000-000000000000'

const at = (minutes: number): string => new Date(Date.UTC(2026, 10, 2, 8, minutes)).toISOString()

describe('ActivityService', () => {
  const app = openApp()

  const start = async (kind: ActivityKind, minutes = 0): Promise<Activity> =>
    (await app.ask(activities.start, { body: { kind, date: DAY, at: at(minutes) } })).item
  const change = async (id: string, body: object): Promise<Activity> =>
    (await app.ask(activities.change, { params: { id }, body })).item
  const finish = async (id: string, body: { at: string; fixes?: ReturnType<typeof fixesOf> }): Promise<Activity> =>
    (await app.ask(activities.finish, { params: { id }, body })).item
  // 500 seconds with 1.4 m each
  const walk = (): ReturnType<typeof fixesOf> => fixesOf(501, (t) => ({ north: 1.4 * t }))

  it('has a row from the first second, and no other can start until it is finished', async () => {
    const gym = await start('gym')
    expect(gym).toMatchObject({ kind: 'gym', date: DAY, startedAt: at(0), goingSince: at(0), seconds: 0, track: null })
    expect(gym).toMatchObject({ finishedAt: null, name: null, distanceM: null, kcal: null })
    const { track: _track, ...line } = gym
    expect(await app.ask(activities.going, {})).toEqual({ item: line })
    expect(await app.ask(activities.list, { query: NOVEMBER })).toEqual({ items: [] })

    const body = { kind: 'walk', date: DAY, at: at(1) }
    expect(await app.refusal(activities.start, { body })).toBe('activity_going')
    await finish(gym.id, { at: at(1) })
    expect(await app.ask(activities.going, {})).toEqual({ item: null })
    expect((await start('walk')).kind).toBe('walk')
  })

  it('keeps each set as it is saved, and begins the next time with the same exercises', async () => {
    const { id } = await start('gym')
    const exercises = [
      { id: 'squat', sets: [{ kg: 82.5, times: 8 }] },
      { id: 'own', name: 'Rope climb', sets: [{ kg: 0, times: 3 }] },
      { id: 'dips', sets: [] },
    ]
    const detail = { way: 'gym', v: 1, exercises }
    expect((await change(id, { detail })).detail).toEqual(detail)
    await finish(id, { at: at(40) })

    const next = await start('gym', 60)
    expect(next.detail).toEqual({
      way: 'gym',
      v: 1,
      exercises: [
        { id: 'squat', sets: [] },
        { id: 'own', name: 'Rope climb', sets: [] },
      ],
    })
  })

  it('counts only the time the clock ran', async () => {
    const { id } = await start('gym')
    // ten minutes, a break of five, then five more
    await change(id, { seconds: 600, goingSince: null })
    await change(id, { goingSince: at(15) })
    expect(await finish(id, { at: at(20) })).toMatchObject({ seconds: 900, goingSince: null, finishedAt: at(20) })
  })

  it('measures a route from its places, and lists it without its line', async () => {
    await app.ask(readings.save, { body: { date: '2026-11-01', kind: 'weight', value: 80 } })
    const { id } = await start('walk')
    const done = await finish(id, { at: at(9), fixes: walk() })
    expect(done.distanceM).toBeGreaterThan(690)
    expect(done.distanceM).toBeLessThanOrEqual(701)
    expect(done.seconds).toBeGreaterThan(490)
    expect(done.climbM).toBe(0)
    // 2.5 J × 700 m × 80 kg ÷ 4184 = 33.5
    expect(done.kcal).toBeGreaterThanOrEqual(33)
    expect(done.kcal).toBeLessThanOrEqual(34)

    const { items } = await app.ask(activities.list, { query: NOVEMBER })
    const { track, ...line } = done
    expect(track?.t.length).toBeGreaterThan(50)
    expect(items).toEqual([line])
    expect(await app.ask(activities.get, { params: { id } })).toEqual({ item: done })
  })

  it('keeps the time of a walk whose places were never known', async () => {
    const { id } = await start('walk')
    expect(await finish(id, { at: at(30) })).toMatchObject({ seconds: 1800, distanceM: null, track: null })
  })

  it.each<[string, ActivityKind, number, ActivityDetail | null]>([
    ['59 seconds of gym', 'gym', 59, null],
    ['a pool without a length', 'swim', 600, null],
    // 5 km/h for 43 seconds are 59.7 m
    ['59 m on a treadmill', 'treadmill', 43, null],
  ])('does not keep %s, and lets it go on', async (_what, kind, seconds, detail) => {
    const { id } = await start(kind)
    if (detail) await change(id, { detail })
    const body = { at: new Date(Date.UTC(2026, 10, 2, 8, 0, seconds)).toISOString() }
    expect(await app.refusal(activities.finish, { params: { id }, body })).toBe('nothing_done')
    expect((await app.ask(activities.going, {})).item).toMatchObject({ id, goingSince: at(0) })
  })

  it.each<[string, ActivityKind, number, ActivityDetail]>([
    ['one set of the gym', 'gym', 20, { way: 'gym', v: 1, exercises: [{ id: 'dips', sets: [{ kg: 0, times: 1 }] }] }],
    ['one length', 'swim', 30, { way: 'pool', v: 1, poolM: 25, lengths: 1 }],
    ['one push-up', 'pushups', 10, { way: 'reps', v: 1, sets: [1] }],
    ['one round', 'rope', 10, { way: 'rounds', v: 1, rounds: [9] }],
  ])('keeps %s', async (_what, kind, seconds, detail) => {
    const { id } = await start(kind)
    await change(id, { detail })
    const end = new Date(Date.UTC(2026, 10, 2, 8, 0, seconds)).toISOString()
    expect(await finish(id, { at: end })).toMatchObject({ detail, seconds })
  })

  it('knows the distance of a pool and of a treadmill, until the person says better', async () => {
    const { id } = await start('swim')
    await change(id, { detail: { way: 'pool', v: 1, poolM: 25, lengths: 12 } })
    expect(await finish(id, { at: at(10) })).toMatchObject({ distanceM: 300 })
    expect(await change(id, { distanceM: 320 })).toMatchObject({ distanceM: 320 })
    expect(await change(id, { name: 'Before work' })).toMatchObject({ distanceM: 320, name: 'Before work' })
  })

  it('goes on after it was finished, without the time in between', async () => {
    const { id } = await start('gym')
    await finish(id, { at: at(10) })
    const { item } = await app.ask(activities.reopen, { params: { id }, body: { at: at(12) } })
    expect(item).toMatchObject({ finishedAt: null, goingSince: at(12), seconds: 600 })
    expect(await finish(id, { at: at(13) })).toMatchObject({ seconds: 660 })
  })

  it('does not go on while another one does', async () => {
    const { id } = await start('gym')
    await finish(id, { at: at(10) })
    await start('walk', 11)
    expect(await app.refusal(activities.reopen, { params: { id }, body: { at: at(12) } })).toBe('activity_going')
  })

  it('cuts the start off a route, and puts it back', async () => {
    const { id } = await start('walk')
    const whole = await finish(id, { at: at(9), fixes: walk() })
    const { item: cut } = await app.ask(activities.cut, { params: { id }, body: { from: 250, to: 600 } })
    // half of it, less a step
    expect(cut.distanceM).toBeGreaterThan(335)
    expect(cut.distanceM).toBeLessThan(351)
    expect(Date.parse(cut.startedAt) - Date.parse(whole.startedAt)).toBeGreaterThanOrEqual(250_000)

    const { kcal: _kcal, ...before } = whole
    expect(await app.ask(activities.putBack, { body: before })).toEqual({ item: whole })
    const tooLittle = { params: { id }, body: { from: 0, to: 30 } }
    expect(await app.refusal(activities.cut, tooLittle)).toBe('nothing_done')
  })

  it('brings back what was deleted', async () => {
    const { id } = await start('walk')
    const { kcal, ...before } = await finish(id, { at: at(9), fixes: walk() })
    await app.ask(activities.remove, { params: { id } })
    expect(await app.refusal(activities.get, { params: { id } })).toBe('not_found')
    expect(await app.refusal(activities.remove, { params: { id } })).toBe('not_found')
    expect(await app.ask(activities.putBack, { body: before })).toEqual({ item: { ...before, kcal } })
  })

  it.each([
    ['a weight below nothing', { way: 'gym', v: 1, exercises: [{ id: 'squat', sets: [{ kg: -5, times: 8 }] }] }],
    ['a weight in words', { way: 'gym', v: 1, exercises: [{ id: 'squat', sets: [{ kg: 'eighty', times: 8 }] }] }],
    ['a set without a count', { way: 'gym', v: 1, exercises: [{ id: 'squat', sets: [{ kg: 80 }] }] }],
    ['1,000.5 kg', { way: 'gym', v: 1, exercises: [{ id: 'squat', sets: [{ kg: 1000.5, times: 8 }] }] }],
    ['an exercise nobody knows', { way: 'gym', v: 1, exercises: [{ id: 'curling', sets: [] }] }],
    ['an own exercise without a name', { way: 'gym', v: 1, exercises: [{ id: 'own', sets: [] }] }],
    ['the way of another kind', { way: 'reps', v: 1, sets: [10] }],
    ['a version to come', { way: 'gym', v: 2, exercises: [] }],
  ])('refuses %s', async (_what, detail) => {
    const { id } = await start('gym')
    expect(await app.refusal(activities.change, { params: { id }, body: { detail } })).toBe('invalid_input')
  })

  it.each([
    ['a week and a second', { seconds: 604_801 }],
    ['time below nothing', { seconds: -1 }],
    ['an empty name', { name: ' ' }],
  ])('refuses %s', async (_what, body) => {
    const { id } = await start('gym')
    expect(await app.refusal(activities.change, { params: { id }, body })).toBe('invalid_input')
  })

  it('takes the most it can', async () => {
    const { id } = await start('gym')
    const detail = { way: 'gym', v: 1, exercises: [{ id: 'squat', sets: [{ kg: 1000, times: 1000 }] }] }
    expect(await change(id, { seconds: 604_800, detail })).toMatchObject({ seconds: 604_800, detail })
  })

  it('answers not found for an activity nobody has', async () => {
    const params = { id: NOBODY }
    expect(await app.refusal(activities.get, { params })).toBe('not_found')
    expect(await app.refusal(activities.change, { params, body: { name: 'x' } })).toBe('not_found')
    expect(await app.refusal(activities.finish, { params, body: { at: at(1) } })).toBe('not_found')
    expect(await app.refusal(activities.reopen, { params, body: { at: at(1) } })).toBe('not_found')
    expect(await app.refusal(activities.cut, { params, body: { from: 0, to: 1 } })).toBe('not_found')
  })
})
