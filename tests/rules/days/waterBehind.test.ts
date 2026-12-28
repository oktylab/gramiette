import { expect, it } from 'vitest'
import { waterBehind } from '@/rules/days/waterBehind'

// 3 l from 7:00 to 22:00 are 200 ml an hour
const isBehind = (hour: number, drankMl: number, goalMl = 3000): boolean =>
  waterBehind({ minutes: hour * 60, from: 7 * 60, to: 22 * 60, goalMl, drankMl, behindMl: 300 })

it('measures against drinking evenly over the day', () => {
  // 1000 ml by noon, 1700 by half past three
  expect([isBehind(12, 700), isBehind(12, 710)]).toEqual([true, false])
  expect([isBehind(15.5, 1400), isBehind(15.5, 1410)]).toEqual([true, false])
})

it('lets who is asleep sleep, and who is done be', () => {
  expect([isBehind(6.5, 0), isBehind(22.5, 0)]).toEqual([false, false])
  expect(isBehind(22, 3000)).toBe(false)
  expect(isBehind(12, 0, 0), 'no goal').toBe(false)
})

it('has no pace in a day that ends before it begins', () => {
  expect(waterBehind({ minutes: 600, from: 1200, to: 480, goalMl: 3000, drankMl: 0, behindMl: 300 })).toBe(false)
})
