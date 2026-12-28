import { describe, expect, it } from 'vitest'
import { bucketOf, buckets } from '@/components/charts/buckets'
import { eachDate, type WeekStart, weekOf } from '@/domain/days'

const YEAR = eachDate('2026-01-01', '2026-12-31')

const inWeeksFrom = (start: WeekStart, days: string[]): string[][] => buckets(days, (day) => weekOf(day, start))

describe('the days behind one column', () => {
  it("are a week that starts on the first day of the person's week", () => {
    // 1 January 2026 is a Thursday, so the first week is cut off at its start
    expect(inWeeksFrom('monday', YEAR).at(1)).toEqual(eachDate('2026-01-05', '2026-01-11'))
    expect(inWeeksFrom('saturday', YEAR).at(1)).toEqual(eachDate('2026-01-03', '2026-01-09'))
    expect(inWeeksFrom('monday', YEAR).flat()).toEqual(YEAR)
  })

  it('are a month in two years', () => {
    expect(inWeeksFrom('monday', eachDate('2024-12-29', '2026-12-28')).at(1)?.at(-1)).toBe('2025-01-31')
  })

  it('are a day, a week or a month, by how many there are', () => {
    expect([1, 92, 93, 644, 645].map((days) => bucketOf(days))).toEqual(['day', 'day', 'week', 'week', 'month'])
  })
})
