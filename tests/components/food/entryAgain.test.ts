import { describe, expect, it } from 'vitest'
import { entryAgain } from '@/components/food/entryAgain'
import { EntryInput } from '@/contracts/diaryEntries'
import { entryOf, snapshotOf } from '../../builders/diary'

const ID = '00000000-0000-4000-8000-000000000009'

describe('an entry that comes back', () => {
  it('is the food, or the recipe, it was', () => {
    expect(entryAgain(entryOf({ foodId: ID, amount: 70 }))).toMatchObject({
      foodId: ID,
      amount: 70,
      sourceKind: 'copy',
    })
    expect(entryAgain(entryOf({ recipeId: ID, foodId: null }))).toMatchObject({ recipeId: ID })
  })

  it('comes from its own copy when the catalogue has it no longer', () => {
    const snapshot = snapshotOf({ source: 'off', nutrients: { energy: 250 }, license: 'ODbL' })
    const again = entryAgain(entryOf({ name: 'Old biscuit', brand: 'B', snapshot, note: 'late' }))
    expect(again).toMatchObject({
      note: 'late',
      snapshot: { name: 'Old biscuit', brand: 'B', source: 'off', nutrients: { energy: 250 }, license: 'ODbL' },
    })
    expect(EntryInput.safeParse(again).success).toBe(true)
  })
})
