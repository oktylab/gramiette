import { describe, expect, it } from 'vitest'
import { cutTrack } from '@/rules/activity/cutTrack'
import { kilometres } from '@/rules/activity/kilometres'
import { climbOf, measureTrack } from '@/rules/activity/measureTrack'
import { outline } from '@/rules/activity/outline'
import type { Track } from '@/domain/activity'

const DEGREE = 111_195

// A place every 10 m to the north, as many seconds apart as `took` says.
function line(places: number, took: (i: number) => number, h: (i: number) => number | null = () => 0): Track {
  const each = Array.from({ length: places }, (_, i) => i)
  let now = 0
  return {
    v: 1,
    t: each.map((i) => (now += i ? took(i) : 0)),
    lat: each.map((i) => (i * 10) / DEGREE),
    lon: each.map(() => 0),
    h: each.map(h),
    after: [],
    air: true,
  }
}

describe('climbOf', () => {
  it('counts what goes up, and nothing that comes down', () => {
    expect(climbOf([10, 20, 5, 15], 2)).toBe(20)
  })

  it('counts a rise of the band and none below it', () => {
    expect(climbOf([100, 102], 2)).toBe(2)
    expect(climbOf([100, 101.9, 100, 101.9], 2)).toBe(0)
  })

  it('counts a slow rise in full', () => {
    expect(climbOf([0, 1, 2, 3, 4, 5, 6], 2)).toBe(6)
  })
})

describe('measureTrack', () => {
  it('shares the metres out by slope', () => {
    // 200 m on the level, then 200 m with 10 m up for each 100
    const track = line(
      41,
      () => 7,
      (i) => (i <= 20 ? 0 : (i - 20) * 1),
    )
    const { bySlope, climb } = measureTrack(track)
    // the steps are -45 to 45 % by fives: the level is the tenth, 10 % the twelfth
    expect(bySlope).toHaveLength(19)
    expect((bySlope[9] ?? 0) + (bySlope[10] ?? 0) + (bySlope[11] ?? 0)).toBe(400)
    expect(bySlope[9]).toBeGreaterThanOrEqual(200)
    // evening out over 25 m takes a metre off the top and one off the bottom
    expect(climb).toBeCloseTo(18, 5)
  })

  it('takes a long step for standing still, unless the way was too long for that', () => {
    // 10 m in 60 seconds: 15 of them count; 40 m in 60 seconds: all
    expect(measureTrack(line(3, (i) => (i === 2 ? 60 : 7))).seconds).toBe(22)
    const far = line(3, (i) => (i === 2 ? 60 : 7))
    expect(measureTrack({ ...far, lat: [0, 10 / DEGREE, 50 / DEGREE] }).seconds).toBe(67)
  })
})

describe('kilometres', () => {
  it('has a row for each kilometre and one for the rest', () => {
    // 2,500 m: the first kilometre with 6 seconds for 10 m, the others with 5
    const rows = kilometres(line(251, (i) => (i <= 100 ? 6 : 5)))
    expect(rows.map(({ metres }) => Math.round(metres))).toEqual([1000, 1000, 500])
    expect(rows.map(({ secondsPerKm }) => Math.round(secondsPerKm))).toEqual([600, 500, 500])
  })

  it('leaves out a rest below 100 m', () => {
    expect(kilometres(line(110, () => 5))).toHaveLength(1)
    expect(kilometres(line(112, () => 5))).toHaveLength(2)
  })

  it('has none for a line without a step', () => {
    expect(kilometres(line(1, () => 5))).toEqual([])
    expect(kilometres(line(0, () => 5))).toEqual([])
  })
})

describe('cutTrack', () => {
  it('keeps the places in between and starts the clock again', () => {
    const whole = { ...line(10, () => 5), after: [2, 5, 9] }
    const cut = cutTrack(whole, 10, 40)
    expect(cut.t).toEqual([0, 5, 10, 15, 20, 25, 30])
    // the break at the new first place is none any more
    expect(cut.after).toEqual([3])
    expect(cut.lat[0]).toBe(whole.lat[2])
  })

  it('is empty when nothing lies in between', () => {
    expect(
      cutTrack(
        line(3, () => 5),
        100,
        200,
      ).t,
    ).toEqual([])
  })
})

describe('outline', () => {
  it('draws a way to the north from the bottom to the top, in the middle', () => {
    const points = outline(line(100, () => 5))
    expect(points).toHaveLength(28)
    expect(points[0]).toEqual([0.5, 1])
    expect(points.at(-1)).toEqual([0.5, 0])
  })

  it('draws nothing for one place', () => {
    expect(outline(line(1, () => 5))).toEqual([])
  })
})
