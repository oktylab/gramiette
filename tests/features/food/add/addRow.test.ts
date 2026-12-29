import { describe, expect, it as base } from 'vitest'
import { foodItem, type ListedFood } from '@/components/food'
import { addRow } from '@/features/food/add/addRow'
import { listedFood } from '../../../plugins/builders/listedFoods'

/** `rowOf(food, isChoosing)`: the row of a food, and what was called on it, in order */
const it = base.extend(
  'rowOf',
  () =>
    (food: Partial<ListedFood> = {}, isChoosing = false): { row: ReturnType<typeof addRow>; done: string[] } => {
      const done: string[] = []
      const row = addRow(foodItem(listedFood(food)), {
        isChoosing,
        isPicked: false,
        open: () => done.push('open'),
        add: () => Promise.resolve(done.push('log') > 0),
        toggle: () => done.push('toggle'),
        startChoosing: () => done.push('start'),
      })
      return { row, done }
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('addRow, a row of Add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('logs with the plus and picks when several are chosen', async ({ rowOf }) => {
    const { row, done } = rowOf()
    expect(await row.onAdd?.()).toBe(true)
    row.onHold?.()
    rowOf({}, true).row.onOpen?.()
    expect(done).toEqual(['log', 'start', 'toggle'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens a food whose values are for the prepared product, and never logs or picks it', async ({ rowOf }) => {
    const powder = { qualityFlags: ['prepared'] }
    const { row, done } = rowOf(powder)
    expect(await row.onAdd?.()).toBe(false)
    row.onHold?.()
    const choosing = rowOf(powder, true)
    choosing.row.onOpen?.()
    expect([done, choosing.done]).toEqual([['open', 'start'], ['open']])
  })
})
