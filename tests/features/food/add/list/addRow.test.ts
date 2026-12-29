import { describe, expect, it as base } from 'vitest'
import { foodItem, type ListedFood } from '@/components/food'
import { addRow } from '@/features/food/add/list/addRow'
import { listedFood } from '../../../../plugins/builders/listedFoods'

/** `rowOf(food)`: the row of a food, and what was called on it, in order */
const it = base.extend(
  'rowOf',
  () =>
    (food: Partial<ListedFood> = {}): { row: ReturnType<typeof addRow>; done: string[] } => {
      const done: string[] = []
      const row = addRow(foodItem(listedFood(food)), {
        open: () => done.push('open'),
        add: () => Promise.resolve(done.push('log') > 0),
      })
      return { row, done }
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('addRow, a row of Add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens the food, and logs it with the plus', async ({ rowOf }) => {
    const { row, done } = rowOf()
    row.onOpen?.()
    expect(await row.onAdd?.()).toBe(true)
    expect(done).toEqual(['open', 'log'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens a food whose values are for the prepared product, and never logs it', async ({ rowOf }) => {
    const { row, done } = rowOf({ qualityFlags: ['prepared'] })
    expect(await row.onAdd?.()).toBe(false)
    expect(done).toEqual(['open'])
  })
})
