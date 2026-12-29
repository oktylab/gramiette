import { expect, it } from 'vitest'
import { kilometres } from '@/rules/activity/kilometres'
import { profileOf } from '@/rules/activity/profile'

// 10 m to the north each time, on a ball where a degree is 111,195 m
const northward = (places: number, every: number): { t: number[]; lat: number[]; lon: number[]; after: number[] } => ({
  t: Array.from({ length: places }, (_, i) => i * every),
  lat: Array.from({ length: places }, (_, i) => (i * 10) / 111_195),
  lon: Array.from({ length: places }, () => 0),
  after: [],
})

it('has the speed and the metres of each place, and no heights the phone did not know', () => {
  const way = northward(21, 5)
  const { along, speeds, heights } = profileOf({ v: 1, ...way, air: false, h: way.t.map(() => null) })
  expect(along.at(-1)).toBeCloseTo(200, 0)
  // 10 m in 5 s are 2 m/s
  for (const speed of speeds) expect(speed).toBeCloseTo(7.2, 1)
  expect(heights).toBeNull()
})

it('gives each whole kilometre its time, and a rest from 100 m on', () => {
  // 1,250 m at 2 m/s: 500 s for a kilometre
  const rows = kilometres(northward(126, 5))
  expect(rows.map(({ metres }) => Math.round(metres))).toEqual([1000, 250])
  for (const { secondsPerKm } of rows) expect(secondsPerKm).toBeCloseTo(500, 0)
  // 1,090 m
  expect(kilometres(northward(110, 5))).toHaveLength(1)
})
