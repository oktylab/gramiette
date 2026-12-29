import { describe, expect, it } from 'vitest'
import { entryAgain } from '@/components/food/entryAgain'
import { EntryInput } from '@/contracts/diaryEntries'
import { entryOf, snapshotOf } from '../../plugins/builders/diary'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('entryAgain, an entry that comes back', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the food, or the recipe, it was', () => {
    const id = '00000000-0000-4000-8000-000000000009'
    expect(entryAgain(entryOf({ foodId: id, amount: 70 }))).toMatchObject({
      foodId: id,
      amount: 70,
      sourceKind: 'copy',
    })
    expect(entryAgain(entryOf({ recipeId: id, foodId: null }))).toMatchObject({ recipeId: id })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
