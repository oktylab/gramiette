import { expect, it } from 'vitest'
import { median, roundTo, tenths } from '@/domain/numbers'

it('roundTo takes a step, tenths keeps one decimal', () => {
  expect(roundTo(82.36, 5)).toBe(80)
  expect(tenths(82.36)).toBe(82.4)
  expect(tenths(0.1 + 0.2)).toBe(0.3)
})

it('the median of an odd and an even number', () => {
  expect([median([3, 1, 2]), median([4, 1, 2, 3])]).toEqual([2, 2.5])
})
