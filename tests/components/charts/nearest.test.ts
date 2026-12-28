import { expect, it } from 'vitest'
import { nearest } from '@/components/charts/nearest'

it('finds the nearest place that has a value', () => {
  const x = (index: number): number => index * 10
  const isEnd = (index: number): boolean => index === 0 || index === 3
  expect(nearest(11, 4, x, isEnd)).toBe(0)
  expect(nearest(19, 4, x, isEnd)).toBe(3)
  expect(nearest(5, 4, x, () => false)).toBe(-1)
})
