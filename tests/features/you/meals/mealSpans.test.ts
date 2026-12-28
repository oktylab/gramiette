import { describe, expect, it } from 'vitest'
import { mealSpans } from '@/features/you/meals/mealSpans'

const usual = ['breakfast', 'lunch', 'dinner', 'snacks'].map((id) => ({ id, name: id }))

describe('the hours of a meal', () => {
  it('go up to the start of the next one, and round to the first', () => {
    expect(mealSpans({ mealSlots: usual, dayStartHour: 0 })).toEqual({
      breakfast: { from: '00:00', to: '10:00' },
      lunch: { from: '10:00', to: '15:00' },
      dinner: { from: '15:00', to: '21:00' },
      snacks: { from: '21:00', to: '00:00' },
    })
  })

  it('start with the day of the person', () => {
    const spans = mealSpans({ mealSlots: usual, dayStartHour: 4 })
    expect(spans.breakfast).toEqual({ from: '04:00', to: '10:00' })
    expect(spans.snacks).toEqual({ from: '21:00', to: '04:00' })
  })

  it('follow the clock, not the order of the list', () => {
    const late = usual.map((meal) => (meal.id === 'snacks' ? { ...meal, from: '08:00' } : meal))
    const spans = mealSpans({ mealSlots: late, dayStartHour: 0 })
    expect(spans.snacks).toEqual({ from: '08:00', to: '10:00' })
    expect(spans.dinner).toEqual({ from: '15:00', to: '00:00' })
  })

  it('are none for a meal without a start', () => {
    const more = [...usual, { id: 'meal_x', name: 'Second breakfast' }]
    expect(mealSpans({ mealSlots: more, dayStartHour: 0 }).meal_x).toBeUndefined()
  })
})
