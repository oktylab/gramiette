import { describe, expect, it } from 'vitest'
import { OwnPortions } from '@/components/food/OwnPortions'
import { usualPortions } from '@/features/today/usualPortions'
import { listedFood } from '../../builders/listedFoods'

const last = { amount: 50, unit: 'g', mealSlot: 'lunch', at: '2026-03-01T08:00:00.000Z' }

describe('usual portions', () => {
  it('leave out a food whose values are for the prepared product: a tap logs them', () => {
    const foods = [listedFood({ last }), listedFood({ id: 'powder', qualityFlags: ['prepared'], last })]
    expect(usualPortions(foods, new OwnPortions([])).map(({ food, energy }) => [food.id, energy])).toEqual([
      ['food', 50],
    ])
  })
})
