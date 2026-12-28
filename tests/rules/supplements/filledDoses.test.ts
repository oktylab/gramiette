import { describe, expect, it } from 'vitest'
import { filledDoses } from '@/rules/supplements/filledDoses'

const took = (id: string, scheduledTime: string | null): { id: string; scheduledTime: string | null } => ({
  id,
  scheduledTime,
})
const TWICE = ['08:00', '20:00']
const filled = (...intakes: ReturnType<typeof took>[]): (string | null)[] =>
  filledDoses(TWICE, intakes).map((intake) => intake?.id ?? null)

describe('which intake is which dose of the plan', () => {
  it('the one logged for that time', () => {
    expect(filled(took('b', '20:00'))).toEqual([null, 'b'])
    expect(filled(took('b', '20:00'), took('a', '08:00'))).toEqual(['a', 'b'])
  })

  it('one without a time, or for a time that is no longer planned, fills the first open dose', () => {
    expect(filled(took('a', null))).toEqual(['a', null])
    expect(filled(took('a', '07:00'))).toEqual(['a', null])
    expect(filled(took('a', null), took('b', '08:00'))).toEqual(['b', 'a'])
  })

  it('more than was planned fills no more than there is', () => {
    expect(filled(took('a', null), took('b', null), took('c', null))).toEqual(['a', 'b'])
    expect(filledDoses([], [took('a', null)])).toEqual([])
    expect(filled()).toEqual([null, null])
  })
})
