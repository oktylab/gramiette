import { describe, expect, it } from 'vitest'
import type { ActivityDetail } from '@/domain/activity'
import { sentenceOf } from '@/features/activity/saved/sentenceOf'
import { lineOf, linesBefore } from '../../../builders/activityLines'

const bench = (...kgs: number[]): ActivityDetail => ({
  way: 'gym',
  v: 1,
  exercises: [{ id: 'benchPress', sets: kgs.map((kg) => ({ kg, times: 8 })) }],
})
const gym = (detail: ActivityDetail): ReturnType<typeof lineOf> => lineOf({ kind: 'gym', distanceM: null, detail })

describe('sentenceOf a route', () => {
  it('is the longest only beside two others of its kind in 28 days', () => {
    const walk = lineOf({ distanceM: 3000 })
    expect(sentenceOf(walk, null, [walk, ...linesBefore(2000, 2900)])?.key).toBe('act.say.longest')
    expect(sentenceOf(walk, null, [walk, ...linesBefore(2000, 3000)])).toBeNull()
    expect(sentenceOf(walk, null, [walk, ...linesBefore(2000)])).toBeNull()
    // the 29th day before it, and a run
    const other = lineOf({ id: '00000000-0000-4000-8000-000000000002', distanceM: 2000, date: '2026-11-29' })
    expect(sentenceOf(walk, null, [walk, ...linesBefore(2000), other])).toBeNull()
    expect(
      sentenceOf(walk, null, [walk, ...linesBefore(2000), { ...other, date: '2026-12-01', kind: 'run' }]),
    ).toBeNull()
    expect(sentenceOf(walk, null, [walk, ...linesBefore(2000), { ...other, date: '2026-12-01' }])).not.toBeNull()
  })

  it('tells a climb from 10 m on, and says nothing when the phone never knew the height', () => {
    expect(sentenceOf(lineOf({ climbM: 10 }), null, [])).toEqual({ key: 'act.say.climbed', climbM: 10 })
    expect(sentenceOf(lineOf({ climbM: 9 }), null, [])).toEqual({ key: 'act.say.flat' })
    expect(sentenceOf(lineOf({ climbM: null }), null, [])).toBeNull()
  })

  it('says that only the time was kept without a way', () => {
    expect(sentenceOf(lineOf({ distanceM: null }), null, [])).toEqual({ key: 'act.say.noRoute' })
  })
})

describe('sentenceOf the gym', () => {
  it('names the heaviest set that went up, and only against the same exercise', () => {
    const now = gym(bench(60, 65))
    expect(sentenceOf(now, gym(bench(60, 62.5)), [])).toMatchObject({ key: 'act.say.lifted', lifted: { kg: 2.5 } })
    expect(sentenceOf(now, gym(bench(65)), [])).toEqual({ key: 'act.say.exercise', values: { n: 1 } })
    expect(sentenceOf(now, null, [])).toEqual({ key: 'act.say.exercise', values: { n: 1 } })
  })

  it('says that only the time was noted when no set was', () => {
    expect(sentenceOf(gym(bench()), null, [])).toEqual({ key: 'act.say.timeOnly' })
  })
})

describe('sentenceOf what is counted', () => {
  const pushups = (...sets: number[]): ReturnType<typeof lineOf> =>
    lineOf({ kind: 'pushups', distanceM: null, detail: { way: 'reps', v: 1, sets } })

  it('compares all of them with the last time, and is silent when it was not more', () => {
    expect(sentenceOf(pushups(20, 15), pushups(18, 14), [])).toEqual({ key: 'act.say.more', values: { n: 3 } })
    expect(sentenceOf(pushups(20), pushups(20), [])).toBeNull()
    expect(sentenceOf(pushups(20), null, [])).toBeNull()
  })

  it('has a word of its own for a single length more', () => {
    const swim = (lengths: number): ReturnType<typeof lineOf> =>
      lineOf({ kind: 'swim', detail: { way: 'pool', v: 1, poolM: 25, lengths } })
    expect(sentenceOf(swim(21), swim(20), [])).toEqual({ key: 'act.say.moreLength', values: { n: 1 } })
    expect(sentenceOf(swim(22), swim(20), [])).toEqual({ key: 'act.say.moreLengths', values: { n: 2 } })
    expect(sentenceOf(swim(20), swim(22), [])).toEqual({ key: 'act.say.lengths', values: { n: 20 } })
  })
})
