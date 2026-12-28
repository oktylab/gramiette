import { expect, it } from 'vitest'
import { bandPath, linePath } from '@/components/charts/paths'

const x = (index: number): number => index * 10
const y = (value: number): number => value

it('draws a line across a day without a value instead of down to zero', () => {
  expect(linePath([5, null, 7], x, y)).toBe('M0.0 5.0L20.0 7.0')
})

it('draws no area that is only one day wide', () => {
  expect(bandPath([1, null], [2, null], x, y)).toBe('')
})
