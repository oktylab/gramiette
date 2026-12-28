import { describe, expect, it } from 'vitest'
import { proteinFeedings } from '@/rules/energy/training'

describe('from how much protein on a meal counts', () => {
  it.each([
    [90, undefined, 36, '0.4 g a kg'],
    [48, undefined, 20, 'never less than 20 g, though 0.4 × 48 is 19'],
    [null, 140, 35, 'a quarter of the target of somebody without a weight'],
    [null, 60, 20, 'never less than 20 g of that either'],
    [null, undefined, 25, 'a usual meal when nothing is known'],
    [90, 200, 36, 'the weight goes before the target'],
  ])('for %s kg and a target of %s it is %d g: %s', (weightKg, target, per, _why) => {
    expect(proteinFeedings([], weightKg, target).per).toBe(per)
  })
})

it('counts the meals that have it, one that has just that as well', () => {
  expect(proteinFeedings([36, 35.9, 60, 4], 90).count).toBe(2)
})

it('asks for four a day, and for no more than there are meals', () => {
  const goals = [undefined, 6, 4, 2, 0].map((meals) => proteinFeedings([], 90, undefined, meals).goal)
  expect(goals).toEqual([4, 4, 4, 2, 1])
})
