import { describe, expect, it } from 'vitest'
import { foodItem } from '@/components/food'
import { addRow } from '@/features/food/add/addRow'
import { listedFood } from '../../../builders/listedFoods'

const PLAIN = foodItem(listedFood())
const POWDER = foodItem(listedFood({ qualityFlags: ['prepared'] }))

function rowOf(item: typeof PLAIN, isChoosing = false): { row: ReturnType<typeof addRow>; done: string[] } {
  const done: string[] = []
  const row = addRow(item, {
    isChoosing,
    isPicked: false,
    open: () => done.push('open'),
    add: () => Promise.resolve(done.push('log') > 0),
    toggle: () => done.push('toggle'),
    startChoosing: () => done.push('start'),
  })
  return { row, done }
}

describe('a row of Add', () => {
  it('logs with the plus and picks when several are chosen', async () => {
    const { row, done } = rowOf(PLAIN)
    expect(await row.onAdd?.()).toBe(true)
    row.onHold?.()
    rowOf(PLAIN, true).row.onOpen?.()
    expect(done).toEqual(['log', 'start', 'toggle'])
  })

  it('opens a food whose values are for the prepared product, and never logs or picks it', async () => {
    const { row, done } = rowOf(POWDER)
    expect(await row.onAdd?.()).toBe(false)
    row.onHold?.()
    const choosing = rowOf(POWDER, true)
    choosing.row.onOpen?.()
    expect([done, choosing.done]).toEqual([['open', 'start'], ['open']])
  })
})
