import { describe, expect, it } from 'vitest'
import { headlineOf } from '@/frontend/utils/nutrients/nutrientArcs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('headlineOf, the big number', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['what is left', 1200, 2000, false, { shows: 'left', kcal: 800, isOnTarget: false }],
    ['what is missing once the day is over', 1200, 2000, true, { shows: 'under', kcal: 800, isOnTarget: false }],
    ['what is too much', 2300, 2000, false, { shows: 'over', kcal: 300, isOnTarget: false }],
    ['on target just below', 1950, 2000, false, { shows: 'left', kcal: 50, isOnTarget: true }],
    ['on target just above', 2050, 2000, false, { shows: 'over', kcal: 50, isOnTarget: true }],
    ['what was eaten, without a target', 1200, undefined, true, { shows: 'eaten', kcal: 1200, isOnTarget: false }],
  ])('%s', (_, eaten, goal, isOver, expected) => {
    expect(headlineOf(eaten, goal, isOver)).toEqual(expected)
  })
})
