import { describe, expect } from 'vitest'
import type { Correction } from '@/shared/schemas/activity/activityTrack'
import { readings } from '@/shared/schemas/body/readings'
import { activities, type Activity } from '@/shared/schemas/activity/activities'
import { it as base } from '../../plugins/it/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('walk', async ({ app, walked }) => {
    await app.ask(readings.add, { body: { date: '2026-11-01', kind: 'weight', value: 80 } })
    return walked()
  })
  .extend('corrected', ({ app, walk }) => async (...corrections: Correction[]): Promise<Activity> => {
    return (await app.ask(activities.correct, { params: { id: walk.id }, body: { corrections } })).item
  })
  .extend('south', (): Correction[] => [
    { from: -30, to: -1, is: 'gone', sure: true },
    { from: -30, to: -2, is: 'straight', put: { at: -30, lat: -280 / 111_195, lon: 0 }, sure: true },
  ])
  .extend('north', (): Correction[] => [
    { from: 501, to: 530, is: 'gone', sure: true },
    { from: 502, to: 530, is: 'straight', put: { at: 530, lat: 980 / 111_195, lon: 0 }, sure: true },
  ])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is put right', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts without a part that is left out, and as before once that is taken back', async ({
    app,
    at,
    walk,
    corrected,
  }) => {
    const middle = [{ from: 250, to: 500, is: 'break' as const }]
    const shorter = await corrected(...middle)
    expect(shorter.corrections).toEqual(middle)
    expect(shorter.distanceM).toBeGreaterThan(340)
    expect(shorter.distanceM).toBeLessThanOrEqual(350)
    expect(await corrected()).toEqual(walk)

    const { startedAt, finishedAt } = await corrected({ from: 0, to: 199, is: 'break', sure: true })
    expect([startedAt, finishedAt], 'it begins where the rest does').toEqual([at(3, 20), at(9)])
    const all = { corrections: [{ from: 0, to: 500, is: 'break' }] }
    expect(await app.refusal(activities.correct, { params: { id: walk.id }, body: all })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('took as long as somebody says, over the same metres', async ({ app, at, walk, corrected }) => {
    const took = { from: 0, to: 500, is: 'took', seconds: 800, moves: 'after', sure: true } as const
    const longer = await corrected(took)
    expect([longer.startedAt, longer.finishedAt, longer.distanceM]).toEqual([at(0), at(14), walk.distanceM])
    expect(longer.seconds).toBeGreaterThanOrEqual(795)
    expect(longer.seconds).toBeLessThanOrEqual(800)
    expect(longer.kcal, 'burned at the speed it then was').toBeGreaterThanOrEqual(34)
    expect(longer.kcal).toBeLessThanOrEqual(35)

    const { startedAt, finishedAt, startMoved, endMoved, track } = await corrected({ ...took, moves: 'before' })
    expect([startedAt, finishedAt, startMoved, endMoved], 'the time before it moves').toEqual([at(-5), at(9), -300, 0])
    expect([track.t[0], track.t.at(-1)]).toEqual([0, 800])

    const part = await corrected({ ...took, to: 100, seconds: 40 })
    expect(part.finishedAt, 'what comes after a part moves with it').toBe(at(8))
    expect(part.seconds).toBeGreaterThanOrEqual(435)
    expect(part.seconds).toBeLessThanOrEqual(440)

    const twentyHours = { ...took, seconds: 72_500, moves: 'before' } as const
    expect((await corrected(twentyHours)).date, 'the day it then began on').toBe('2026-11-01')
    expect((await corrected()).date).toBe('2026-11-02')
    const week = { is: 'took', seconds: 604_800, moves: 'after' } as const
    const twoWeeks = [
      { from: 0, to: 100, ...week },
      { from: 100, to: 500, ...week },
    ]
    const refusal = await app.refusal(activities.correct, {
      params: { id: walk.id },
      body: { corrections: twoWeeks },
    })
    expect(refusal, 'more than a week, though no part is so long').toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gets the part before and after that the phone never recorded, and loses it without a trace', async ({
    at,
    walk,
    corrected,
    south,
    north,
  }) => {
    const before = await corrected(...south)
    expect([before.startedAt, before.finishedAt]).toEqual([at(-5), at(9)])
    expect(before.distanceM).toBeCloseTo(980, -1)
    expect(before.seconds).toBeGreaterThanOrEqual(795)
    expect(before.seconds).toBeLessThanOrEqual(800)
    const after = await corrected(...north)
    expect([after.startedAt, after.finishedAt], 'from its last place').toEqual([at(0), at(13, 20)])
    expect(after.distanceM).toBeCloseTo(980, -1)

    const put = { at: 0, lat: -140 / 111_195, lon: 0 }
    const moved = { from: 0, to: 9, is: 'straight', put, sure: true } as const
    expect((await corrected(moved, ...south)).distanceM, 'from where the beginning was put').toBeCloseTo(980, -1)
    const { track } = await corrected(moved, ...south.slice(0, 1))
    expect((track.lat[0] ?? 0) * 111_195).toBeCloseTo(-140, 0)
    const took = { from: -30, to: -1, is: 'took', seconds: 600, moves: 'before', sure: true } as const
    expect((await corrected(...south, took)).startedAt).toBe(at(-10))

    const removed = await corrected(...south, { from: -30, to: -1, is: 'break', sure: true })
    expect({ ...removed, corrections: [] }, 'removed again').toEqual(walk)
    await corrected(...south, ...north)
    expect(await corrected(), 'taken back').toEqual(walk)
  })
})
