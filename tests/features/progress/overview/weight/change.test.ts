import { describe, expect, it } from 'vitest'
import { change, within } from '@/features/progress/overview/weight/change'

describe('the change of a weight', () => {
  it('is what lies between the first and the last known day', () => {
    expect(change(['2026-01-01', '2026-01-02', '2026-01-05'], [80, null, 79])).toEqual({ by: -1, days: 4 })
  })

  it('takes two known days', () => {
    expect(change(['2026-01-01'], [80])).toBeNull()
    expect(change(['2026-01-01', '2026-01-02'], [80, null])).toBeNull()
    expect(change([], [])).toBeNull()
  })
})

describe('a weight that is held', () => {
  it('counts the known days inside the range', () => {
    expect(within([80, 80.5, null, 82], 80, 0.01)).toEqual({ inside: 2, of: 3 })
  })
})
