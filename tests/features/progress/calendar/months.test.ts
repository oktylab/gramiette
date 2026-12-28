import { describe, expect, it } from 'vitest'
import { weekOf } from '@/domain/days'
import { addMonths, monthCells } from '@/features/progress/calendar/months'

describe('the month of the calendar', () => {
  // 1 October 2026 is a Thursday
  it.each([
    ['monday', 3],
    ['sunday', 4],
    ['saturday', 5],
  ] as const)('puts the first of the month under its weekday, week from %s', (start, blank) => {
    const cells = monthCells('2026-10-20', (date) => weekOf(date, start))
    expect(cells.indexOf('2026-10-01')).toBe(blank)
    expect(cells.length % 7).toBe(0)
    expect(cells.filter(Boolean)).toHaveLength(31)
  })
})

describe('a month later', () => {
  it('is its first day, from a long month into a short one and over the year', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-01')
    expect(addMonths('2026-12-28', 1)).toBe('2027-01-01')
    expect(addMonths('2026-01-05', -1)).toBe('2025-12-01')
  })
})
