import { describe, expect, it } from 'vitest'
import { headlineOf } from '@/features/today/overview/headline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('headlineOf, the big number', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['what is left', 1200, 2000, { shows: 'left', kcal: 800, isOnTarget: false }],
    ['what is too much', 2300, 2000, { shows: 'over', kcal: 300, isOnTarget: false }],
    ['on target just below', 1950, 2000, { shows: 'left', kcal: 50, isOnTarget: true }],
    ['on target just above', 2050, 2000, { shows: 'over', kcal: 50, isOnTarget: true }],
    ['what was eaten, without a target', 1200, undefined, { shows: 'eaten', kcal: 1200, isOnTarget: false }],
  ])('%s', (_, eaten, goal, expected) => {
    expect(headlineOf(eaten, goal)).toEqual(expected)
  })
})
