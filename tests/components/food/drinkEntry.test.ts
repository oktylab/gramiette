import { describe, expect, it } from 'vitest'
import { drinkEntry } from '@/components/food/drinkEntry'
import { DRINKS } from '@/config/drinks'
import { translator } from '@/i18n'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'

function entry(id: string, ml: number): ReturnType<typeof drinkEntry> {
  const drink = DRINKS.find((one) => one.id === id)
  if (!drink) throw new Error(`${id} is not in the list`)
  return drinkEntry(drink, ml, '2026-01-05', translator('en'))
}

describe('a drink of the list', () => {
  it('counts its alcohol for the amount that was drunk', () => {
    const { snapshot, amount, unit, estimated } = entry('beer', 500)
    expect(nutrientsFor(snapshot, { amount, unit }).nutrients.alcohol).toBeCloseTo(19.5)
    expect(estimated).toBe(true)
  })

  it('water is no estimate', () => {
    expect(entry('water', 250)).toMatchObject({ estimated: false, amount: 250, unit: 'ml', mealSlot: 'drinks' })
  })
})
