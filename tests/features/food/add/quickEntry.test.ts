import { describe, expect, it } from 'vitest'
import { NO_NUMBERS, quickEnergy, quickNutrients } from '@/features/food/add/quickEntry'

const MACROS = { protein: 10, carbohydrate: 20, fat: 5 }

describe('numbers typed off a menu', () => {
  it('has the energy that was typed, in kcal', () => {
    expect(quickEnergy({ ...NO_NUMBERS, energy: 500 }, false)).toBe(500)
    expect(quickEnergy({ ...NO_NUMBERS, energy: 418.4 }, true)).toBeCloseTo(100)
  })

  it('works the energy out only from all three macros', () => {
    expect(quickEnergy({ ...NO_NUMBERS, ...MACROS }, false)).toBe(165)
    expect(quickEnergy({ ...NO_NUMBERS, ...MACROS, fat: null }, false)).toBeNull()
  })

  it('keeps what was left empty unknown', () => {
    expect(quickNutrients({ ...NO_NUMBERS, protein: 30, fat: 0 }, false)).toEqual({ protein: 30, fat: 0 })
    expect(quickNutrients(NO_NUMBERS, false)).toEqual({})
  })
})
