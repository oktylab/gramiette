import { describe, expect, it } from 'vitest'
import { entryAgain } from '@/frontend/utils/foods/foodEntry'
import { EntryInput } from '@/shared/schemas/diary/diaryEntries'
import { entryOf, snapshotOf } from '../../../plugins/builders/diary'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('entryAgain, an entry that comes back', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the food it was', () => {
    const id = '00000000-0000-4000-8000-000000000009'
    expect(entryAgain(entryOf({ foodId: id, amount: 70 }))).toMatchObject({
      foodId: id,
      amount: 70,
      sourceKind: 'copy',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([{ foodId: '00000000-0000-4000-8000-000000000009' }, {}])(
    'brings the copy it was logged with: %j',
    (what) => {
      const snapshot = snapshotOf({ nutrients: { energy: 250 }, density: 0.92 })
      expect(entryAgain(entryOf({ ...what, snapshot })).kept).toEqual(snapshot)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from its own copy when the catalogue has it no longer', () => {
    const imageUrl = 'photo:00000000-0000-4000-8000-000000000008'
    const kept = { source: 'off', nutrients: { energy: 250 }, license: 'ODbL', imageUrl }
    const snapshot = snapshotOf(kept)
    const again = entryAgain(entryOf({ name: 'Old biscuit', brand: 'B', snapshot, note: 'late' }))
    expect(again).toMatchObject({
      note: 'late',
      snapshot: { name: 'Old biscuit', brand: 'B', ...kept },
    })
    expect(EntryInput.safeParse(again).success).toBe(true)
  })
})
