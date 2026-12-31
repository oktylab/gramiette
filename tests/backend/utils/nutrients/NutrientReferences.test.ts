import { describe, expect, it } from 'vitest'
import { nutrientReferences } from '@/backend/utils/nutrients/NutrientReferences'
import { DRI_CODES } from '@/shared/enums/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('nutrientReferences', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('days needed, and the six that are our assumption', () => {
    expect(DRI_CODES.filter((code) => nutrientReferences.of(code).judge.assumed).sort()).toEqual([
      'copper',
      'iodine',
      'manganese',
      'selenium',
      'vitamin_b5',
      'vitamin_b7',
    ])
    expect(
      (['iron', 'vitamin_c', 'selenium', 'vitamin_d', 'caffeine'] as const).map(
        (code) => nutrientReferences.of(code).judge.minDays,
      ),
    ).toEqual([7, 14, 28, 90, 1])
  })
})
