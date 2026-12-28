import { describe, expect, it } from 'vitest'
import type { RingDay } from '@/contracts/rings'
import { hasData } from '@/features/progress/calendar/hasData'

const day = (facts: Partial<RingDay>): RingDay => ({
  date: '2026-10-12',
  logged: false,
  values: {},
  targets: {},
  partial: [],
  ...facts,
})

describe('a day with data', () => {
  it('has food, a value, or a supplement that was taken', () => {
    expect(hasData(day({ logged: true }))).toBe(true)
    expect(hasData(day({ values: { water: 0 } }))).toBe(true)
    expect(hasData(day({ values: { supplements: 1 } }))).toBe(true)
  })

  it('is not one with a dose that was only due', () => {
    expect(hasData(day({ values: { supplements: 0 }, targets: { supplements: 2 } }))).toBe(false)
    expect(hasData(undefined)).toBe(false)
  })
})
