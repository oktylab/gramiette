import { describe, expect, it } from 'vitest'
import { nearDay, shownDay } from '@/features/today/shownDay'

const TODAY = '2026-03-02'

describe('the day of the address', () => {
  it.each([
    ['a day before', '2025-12-31', '2025-12-31'],
    ['the last day ahead', '2026-03-09', '2026-03-09'],
    ['a day too far ahead', '2026-03-10', TODAY],
    ['no day', null, TODAY],
    ['something else', 'soon', TODAY],
  ])('%s', (_, asked, shown) => {
    expect(shownDay(asked, TODAY)).toBe(shown)
  })
})

describe('the name of a day', () => {
  it('is a word for the days next to today only', () => {
    const names = ['2026-02-28', '2026-03-01', TODAY, '2026-03-03', '2026-03-04'].map((date) => nearDay(date, TODAY))
    expect(names).toEqual([null, 'yesterday', 'today', 'tomorrow', null])
  })
})
