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
  it('has food or a value', () => {
    expect(hasData(day({ logged: true }))).toBe(true)
    expect(hasData(day({ values: { water: 0 } }))).toBe(true)
  })

  it('is not one with a target only', () => {
    expect(hasData(day({ targets: { water: 2000 } }))).toBe(false)
    expect(hasData(undefined)).toBe(false)
  })
})
