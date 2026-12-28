import { describe, expect, it } from 'vitest'
import { mealsOfDay } from '@/rules/meals/mealsOfDay'

const SLOTS = [
  { id: 'lunch', name: 'Lunch' },
  { id: 'dinner', name: 'Dinner' },
]

const entry = (mealSlot: string, energy: number): Parameters<typeof mealsOfDay>[1][number] => ({
  mealSlot,
  nutrients: { energy },
  nutrientFlags: {},
})

describe('mealsOfDay', () => {
  it('shows every meal, the empty ones too, each with its sum', () => {
    const meals = mealsOfDay(SLOTS, [entry('dinner', 300), entry('dinner', 200)])
    expect(meals.map(({ name, entries, subtotal }) => [name, entries.length, subtotal.totals])).toEqual([
      ['Lunch', 0, {}],
      ['Dinner', 2, { energy: 500 }],
    ])
  })

  it('still shows a meal that was removed since, under its id', () => {
    const meals = mealsOfDay(SLOTS, [entry('brunch', 300), entry('lunch', 200)])
    expect(meals.map(({ id, name }) => [id, name])).toEqual([
      ['lunch', 'Lunch'],
      ['dinner', 'Dinner'],
      ['brunch', 'brunch'],
    ])
  })

  it('leaves the drinks to their own section', () => {
    expect(mealsOfDay([], [entry('drinks', 40)])).toEqual([])
  })
})
