import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { localISO, setDayStart } from '@/page/format/days'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  setDayStart()
  vi.useRealTimers()
})

// What day it is for this person at this hour of 1 March.
function todayAt(hour: number, minute: number, start?: number): string {
  vi.setSystemTime(new Date(2028, 2, 1, hour, minute))
  setDayStart(start)
  return localISO()
}

it('a day that starts at 3 has the hours before it on the evening before', () => {
  expect(todayAt(2, 45)).toBe('2028-03-01')
  // a leap year
  expect(todayAt(2, 45, 3)).toBe('2028-02-29')
  expect(todayAt(3, 0, 3)).toBe('2028-03-01')
})

it.each([-2, 0, 7, 24])('a day that starts at %i starts at midnight', (start) => {
  expect(todayAt(0, 5, start)).toBe('2028-03-01')
})

it('the date of a given moment is the one on the wall, whenever the day starts', () => {
  setDayStart(5)
  expect(localISO(new Date(2028, 8, 9, 0, 30))).toBe('2028-09-09')
})
