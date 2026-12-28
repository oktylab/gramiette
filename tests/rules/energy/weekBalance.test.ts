import { describe, expect, it } from 'vitest'
import { type BalanceDay, weekBalance } from '@/rules/energy/weekBalance'

// Wednesday 11 November 2026; the week began on Monday the 9th
const WEDNESDAY = '2026-11-11'

const ate = (date: string, energy: number | undefined, more: Partial<BalanceDay> = {}): BalanceDay => ({
  date: `2026-11-${date}`,
  logged: energy !== undefined,
  incomplete: false,
  energy,
  target: 1800,
  ...more,
})

const balance = (days: BalanceDay[], leastShare = 0.5): ReturnType<typeof weekBalance> =>
  weekBalance(days, WEDNESDAY, 'monday', leastShare)

describe('the week so far', () => {
  it('is what the days from its first to yesterday are off their targets by', () => {
    const days = [ate('08', 4000), ate('09', 1500), ate('10', 2000), ate('11', 700)]
    // 300 under and 200 over; Sunday was last week, and today is not over
    expect(balance(days)).toEqual({ kcal: -100, days: 2 })
  })

  it('begins on the day the person chose', () => {
    const days = [ate('07', 1900), ate('08', 4000), ate('09', 1500), ate('10', 2000)]
    expect(weekBalance(days, WEDNESDAY, 'sunday', 0.5)).toEqual({ kcal: 2100, days: 3 })
    expect(weekBalance(days, WEDNESDAY, 'saturday', 0.5)).toEqual({ kcal: 2200, days: 4 })
  })

  it('holds each day against the target it had', () => {
    expect(balance([ate('09', 1500, { target: 1500 }), ate('10', 2000, { target: 2300 })])?.kcal).toBe(-300)
  })

  it('says nothing after a single day', () => {
    expect(balance([ate('09', 1500)])).toBeNull()
    expect(balance([ate('09', 1500), ate('10', 2000, { target: null })])).toBeNull()
  })
})

describe('a day that is left out', () => {
  const others = [ate('08', 1800), ate('09', 1800)]
  const daysWith = (day: BalanceDay, leastShare?: number): number | undefined =>
    weekBalance([...others, day], WEDNESDAY, 'sunday', leastShare ?? 0.5)?.days

  it('was not logged, or looks unfinished', () => {
    expect(daysWith(ate('10', undefined))).toBe(2)
    expect(daysWith(ate('10', 1700, { incomplete: true }))).toBe(2)
  })

  it('has less than the share of its target that a full day has', () => {
    expect(daysWith(ate('10', 900))).toBe(3)
    expect(daysWith(ate('10', 899))).toBe(2)
    // without a share any day will do
    expect(daysWith(ate('10', 899), 0)).toBe(3)
  })

  it('is one that the person said was not all, however much it is', () => {
    expect(daysWith(ate('10', 2500, { status: 'partial' }))).toBe(2)
  })

  it('has food without calories, though the person said that it was all', () => {
    expect(daysWith(ate('10', undefined, { logged: true, status: 'complete' }))).toBe(2)
  })
})

it('believes a little that was all, and a day without food', () => {
  const days = [ate('09', 400, { status: 'complete' }), ate('10', undefined, { status: 'fast' })]
  // 1400 and 1800 under
  expect(balance(days)).toEqual({ kcal: -3200, days: 2 })
})
