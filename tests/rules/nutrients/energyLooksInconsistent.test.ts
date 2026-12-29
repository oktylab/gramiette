import { describe, expect, it } from 'vitest'
import { energyLooksInconsistent } from '@/rules/nutrients/energyLooksInconsistent'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('energyLooksInconsistent', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    // 4 × 10 + 4 × 20 + 9 × 10 = 210 kcal
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 214 }, false, 'what a label rounds'],
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 878 }, true, 'kJ in the place of kcal'],
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 157 }, true, '53 kcal less, of 210 more than a quarter'],
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 158 }, false, '52 kcal less, not a quarter'],
    [{ protein: 1, carbohydrate: 1, fat: 0, energy: 47 }, false, '39 kcal more, though six times as much'],
    [{ protein: 1, carbohydrate: 1, fat: 0, energy: 49 }, true, '41 kcal more'],
    [{ protein: 0, carbohydrate: 0, fat: 0, alcohol: 32, energy: 224 }, false, 'a spirit: 7 × 32'],
    [{ protein: 0, carbohydrate: 0, fat: 0, fibre: 80, energy: 160 }, false, 'a bran: 2 × 80'],
    [{ protein: 10, fat: 10, energy: 900 }, false, 'nothing, while a macro is not stated'],
    [{ protein: 10, carbohydrate: 20, fat: 10 }, false, 'nothing, without the energy'],
  ])('%j is doubtful: %s (%s)', (nutrients, isDoubtful, _why) => {
    expect(energyLooksInconsistent(nutrients)).toBe(isDoubtful)
  })
})
