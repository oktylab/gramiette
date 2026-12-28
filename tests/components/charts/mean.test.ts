import { expect, it } from 'vitest'
import { mean } from '@/components/charts/mean'

it('is the average of what is known', () => {
  expect(mean([1, null, 3])).toBe(2)
  expect(mean([null])).toBeNull()
})
