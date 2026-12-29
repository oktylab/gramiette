import { describe, expect, it } from 'vitest'
import { columnsOf } from '@/features/today/columnsOf'

const LAYOUT = {
  order: ['drinks', 'week', 'overview', 'activities', 'meals', 'note', 'fits'],
  hidden: ['note', 'fits'],
}

describe('the columns of Today', () => {
  it('is one on a phone, in the order the person chose', () => {
    expect(columnsOf(LAYOUT, false)).toEqual([['drinks', 'week', 'overview', 'activities', 'meals']])
  })

  it('keeps the week, the overview, the activities and the meals in the first of two', () => {
    expect(columnsOf(LAYOUT, true)).toEqual([['week', 'overview', 'activities', 'meals'], ['drinks']])
  })
})
