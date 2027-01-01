import { describe, expect, it } from 'vitest'
import { dateTicks } from '@/frontend/utils/charts/chartDateTicks'
import { eachDate } from '@/shared/utils/days'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the days written under a chart', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are three of a month, the first days of months in a longer time, and as few as there is room for', () => {
    const named = (from: string, to: string, room: number): string[] => {
      const dates = eachDate(from, to)
      return dateTicks(dates, room).map(({ i, kind }) => `${dates[i]} ${kind}`)
    }
    expect(named('2026-11-01', '2026-11-30', 6)).toEqual(['2026-11-01 day', '2026-11-16 day', '2026-11-30 day'])
    expect(named('2026-11-01', '2026-11-30', 1), 'both ends at least').toEqual(['2026-11-01 day', '2026-11-30 day'])
    expect(named('2026-11-01', '2026-11-01', 6), 'a single day').toEqual(['2026-11-01 day'])
    expect(named('2026-01-15', '2026-12-31', 4)).toEqual([
      '2026-03-01 month',
      '2026-06-01 month',
      '2026-09-01 month',
      '2026-12-01 month',
    ])
    expect(dateTicks([], 4)).toEqual([])
  })
})
