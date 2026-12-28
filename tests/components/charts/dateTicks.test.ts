import { expect, it } from 'vitest'
import { dateTicks } from '@/components/charts/dateTicks'
import { eachDate } from '@/domain/days'

it('names a few days of a month', () => {
  const month = eachDate('2026-11-01', '2026-11-30')
  expect(dateTicks(month, 4).map(({ i }) => i)).toEqual([0, 15, 29])
})

it('names the first days of months in a year', () => {
  const year = eachDate('2026-01-01', '2026-12-31')
  const ticks = dateTicks(year, 4)
  expect(ticks.length).toBeLessThanOrEqual(4)
  expect(ticks.every(({ i, kind }) => kind === 'month' && year.at(i)?.endsWith('-01'))).toBe(true)
})
