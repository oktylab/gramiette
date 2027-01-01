import { describe, expect, it } from 'vitest'
import { energyLooksInconsistent } from '@/backend/utils/nutrients/plausible'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('energyLooksInconsistent, the energy of a label against 4, 4, 9, 7 and 2 kcal a gram', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 214 }, false, 'what a label rounds'],
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 878 }, true, 'kJ in the place of kcal'],
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 157 }, true, '53 kcal less, of 210 more than a quarter'],
    [{ protein: 10, carbohydrate: 20, fat: 10, energy: 158 }, false, '52 kcal less, not a quarter'],
    [{ protein: 1, carbohydrate: 1, fat: 0, energy: 48 }, false, '40 kcal more, though six times as much'],
    [{ protein: 1, carbohydrate: 1, fat: 0, energy: 49 }, true, '41 kcal more'],
    [{ protein: 0, carbohydrate: 0, fat: 0, alcohol: 32, energy: 224 }, false, 'a spirit: 7 × 32'],
    [{ protein: 0, carbohydrate: 0, fat: 0, fibre: 80, energy: 160 }, false, 'a bran: 2 × 80'],
    [{ protein: 10, fat: 10, energy: 900 }, false, 'a macro is not stated'],
    [{ protein: 10, carbohydrate: 20, fat: 10 }, false, 'the energy is not stated'],
  ] as const)('%j is doubtful: %s, %s', ([nutrients, isDoubtful]) => {
    expect(energyLooksInconsistent(nutrients)).toBe(isDoubtful)
  })
})
