import { describe, expect, it } from 'vitest'
import { lowDays } from '@/rules/energy/lowDays'

describe('days that look half logged', () => {
  const day = (n: number): string => `2026-03-${String(n).padStart(2, '0')}`
  const eaten = (kcal: number[]): Map<string, number> => new Map(kcal.map((k, i) => [day(i + 1), k]))
  const none = (): undefined => undefined

  it('under 70 % of the usual day is asked about', () => {
    const e = eaten([2000, 2100, 1900, 2000, 2000, 1390, 1410])
    expect(lowDays(e, new Set(e.keys()), 0.7, none)).toEqual([{ date: day(6), kcal: 1390, usual: 2000 }])
  })
  it('not when the person said something about the day, and never with 0', () => {
    const e = eaten([2000, 2000, 2000, 2000, 2000, 900])
    expect(lowDays(e, new Set([day(1)]), 0.7, none)).toEqual([])
    expect(lowDays(e, new Set(e.keys()), 0, none)).toEqual([])
  })
  it('in the first days the target stands in for what is usual; without one nobody is asked', () => {
    const e = eaten([2000, 300])
    expect(lowDays(e, new Set(e.keys()), 0.7, () => 2200)).toEqual([{ date: day(2), kcal: 300, usual: 2200 }])
    expect(lowDays(e, new Set(e.keys()), 0.7, none)).toEqual([])
  })
})
