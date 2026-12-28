import { describe, expect, it } from 'vitest'
import { movedMeal, withMeal } from '@/features/you/meals/mealSlots'

const slots = ['a', 'b', 'c'].map((id) => ({ id, name: id }))
const order = (list: { id: string }[]): string => list.map(({ id }) => id).join('')

describe('the meals of the day', () => {
  it('move one place', () => {
    expect(order(movedMeal(slots, 'b', -1))).toBe('bac')
    expect(order(movedMeal(slots, 'b', 1))).toBe('acb')
    expect(order(movedMeal(slots, 'a', 1))).toBe('bac')
  })

  it('keep a new name while they move', () => {
    expect(movedMeal(withMeal(slots, 'c', { name: 'Late' }), 'c', -1)[1]).toEqual({ id: 'c', name: 'Late' })
  })
})
