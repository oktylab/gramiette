import { describe, expect } from 'vitest'
import { activities, type Activity } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import type { Correction } from '@/domain/activity'
import { it as base } from '../../plugins/it/activity'

/**
 * `walk`: 700 m from 8:00:00 to 8:09:00, whose last place came after 500 seconds; `correct(corrections)`: the same walk
 * after them; `south`: a part before it, from 280 m away; `north`: one after it, to 280 m further on. A part that is added
 * takes 300 seconds
 */
const it = base
  .extend('walk', ({ walked }) => walked())
  .extend('correct', ({ app, walk }) => async (corrections: Correction[]): Promise<Activity> => {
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
describe('correct, how long it took', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends later where a part took longer, over the same metres', async ({ correct, walk, at }) => {
    const longer = await correct([{ from: 0, to: 500, is: 'took', seconds: 800, moves: 'after', sure: true }])
    expect([longer.startedAt, longer.finishedAt, longer.distanceM]).toEqual([at(0), at(14), walk.distanceM])
    expect(longer.seconds).toBeGreaterThanOrEqual(795)
    expect(longer.seconds).toBeLessThanOrEqual(800)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins earlier where the time before it moves', async ({ correct, at }) => {
    const { startedAt, finishedAt, startMoved, endMoved, track } = await correct([
      { from: 0, to: 500, is: 'took', seconds: 800, moves: 'before', sure: true },
    ])
    expect([startedAt, finishedAt, startMoved, endMoved]).toEqual([at(-5), at(9), -300, 0])
    expect([track.t[0], track.t.at(-1)]).toEqual([0, 800])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts what is burned by the speed it then was', async ({ app, correct }) => {
    await app.ask(readings.save, { body: { date: '2026-11-01', kind: 'weight', value: 80 } })
    const { kcal } = await correct([{ from: 0, to: 500, is: 'took', seconds: 800, moves: 'after', sure: true }])
    // 0.875 m/s: 1.44 + 1.94 × 0.944 + 0.24 × 0.586 = 3.41 W less 1.162 of rest, × 80 kg × 800 s ÷ 4184 = 34.4
    expect(kcal).toBeGreaterThanOrEqual(34)
    expect(kcal).toBeLessThanOrEqual(35)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves what comes after a part, and not how long that took', async ({ correct, at }) => {
    const { finishedAt, seconds } = await correct([
      { from: 0, to: 100, is: 'took', seconds: 40, moves: 'after', sure: true },
    ])
    expect(finishedAt).toBe(at(8))
    expect(seconds).toBeGreaterThanOrEqual(435)
    expect(seconds).toBeLessThanOrEqual(440)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts for the day it then began on', async ({ correct }) => {
    const twentyHours = { from: 0, to: 500, is: 'took', seconds: 72_500, moves: 'before' } as const
    expect((await correct([twentyHours])).date).toBe('2026-11-01')
    expect((await correct([])).date).toBe('2026-11-02')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('correct, a time that cannot be', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses more than a week, though no part of it is so long', async ({ app, walk }) => {
    const week = { is: 'took', seconds: 604_800, moves: 'after' } as const
    const corrections = [
      { from: 0, to: 100, ...week },
      { from: 100, to: 500, ...week },
    ]
    expect(await app.refusal(activities.correct, { params: { id: walk.id }, body: { corrections } })).toBe(
      'invalid_input',
    )
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('correct, a part that was never recorded', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins the way before the phone did', async ({ correct, south, at }) => {
    const { startedAt, finishedAt, distanceM, seconds } = await correct(south)
    expect([startedAt, finishedAt]).toEqual([at(-5), at(9)])
    expect(distanceM).toBeCloseTo(980, -1)
    expect(seconds).toBeGreaterThanOrEqual(795)
    expect(seconds).toBeLessThanOrEqual(800)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on after the phone stopped, from its last place', async ({ correct, north, at }) => {
    const { startedAt, finishedAt, distanceM } = await correct(north)
    // 500 and 300 seconds after 8 o'clock
    expect([startedAt, finishedAt]).toEqual([at(0), at(13, 20)])
    expect(distanceM).toBeCloseTo(980, -1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on from where somebody put the beginning', async ({ correct, south }) => {
    // the first dot 140 m further south than the phone said, and the part before it from as far again
    const put = { at: 0, lat: -140 / 111_195, lon: 0 }
    const moved = { from: 0, to: 9, is: 'straight', put, sure: true } as const
    expect((await correct([moved, ...south])).distanceM).toBeCloseTo(980, -1)
    const { track } = await correct([moved, ...south.slice(0, 1)])
    expect((track.lat[0] ?? 0) * 111_195).toBeCloseTo(-140, 0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes as long as somebody says', async ({ correct, south, at }) => {
    const took = { from: -30, to: -1, is: 'took', seconds: 600, moves: 'before', sure: true } as const
    expect((await correct([...south, took])).startedAt).toBe(at(-10))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is gone without a trace once it is taken back', async ({ correct, south, north, walk }) => {
    await correct([...south, ...north])
    expect(await correct([])).toEqual(walk)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is gone once it is removed again', async ({ correct, south, walk }) => {
    const { corrections: _corrections, ...rest } = await correct([
      ...south,
      { from: -30, to: -1, is: 'break', sure: true },
    ])
    expect(walk).toMatchObject(rest)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('correct, an end that is cut off', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins where the rest does', async ({ correct, at }) => {
    const { startedAt, finishedAt } = await correct([{ from: 0, to: 199, is: 'break', sure: true }])
    expect([startedAt, finishedAt]).toEqual([at(3, 20), at(9)])
  })
})
