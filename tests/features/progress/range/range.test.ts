import { describe, expect, it } from 'vitest'
import { chosenOf, type RangeFacts, rangesFor, spanOf } from '@/features/progress/range/range'

const TODAY = '2026-12-28'
const YESTERDAY = '2026-12-27'
const facts = (first: string | null, goalFrom: string | null = null): RangeFacts => ({ today: TODAY, first, goalFrom })

describe('the ranges to choose from', () => {
  it('are none while there is nothing, or no more than a week', () => {
    expect(rangesFor(facts(null, TODAY))).toEqual([])
    expect(rangesFor(facts('2026-12-22'))).toEqual([])
  })

  it('are the way to the goal beside what there is, from the first day of a goal on', () => {
    expect(rangesFor(facts(TODAY, TODAY))).toEqual(['goal', 'all'])
  })

  it('leave out those that would show no more than everything', () => {
    // eight days
    expect(rangesFor(facts('2026-12-21'))).toEqual(['7', 'all', 'own'])
    expect(rangesFor(facts('2026-11-01', '2026-12-01'))).toEqual(['7', '30', 'goal', 'all', 'own'])
    expect(rangesFor(facts('2025-01-01'))).toEqual(['7', '30', '90', '365', 'all', 'own'])
  })

  it('fall back to everything when the wanted one is not there', () => {
    expect(chosenOf('30', ['7', 'all', 'own'])).toBe('all')
    expect(chosenOf('7', ['7', 'all', 'own'])).toBe('7')
    expect(chosenOf('30', [])).toBe('all')
  })
})

describe('the days of a range', () => {
  const known = facts('2026-10-01', '2026-12-10')

  it('are counted back from the last one', () => {
    expect(spanOf('7', known, null, TODAY)).toEqual({ from: '2026-12-22', to: TODAY })
    expect(spanOf('7', known, null, YESTERDAY)).toEqual({ from: '2026-12-21', to: YESTERDAY })
  })

  it('begin with the goal, or with the first thing known', () => {
    expect(spanOf('goal', known, null, TODAY)).toEqual({ from: '2026-12-10', to: TODAY })
    expect(spanOf('all', known, null, TODAY)).toEqual({ from: '2026-10-01', to: TODAY })
    // began today, and only finished days count
    expect(spanOf('goal', facts(TODAY, TODAY), null, YESTERDAY)).toEqual({ from: YESTERDAY, to: YESTERDAY })
  })

  it('go back two years at most', () => {
    expect(spanOf('all', facts('2020-01-01'), null, TODAY)).toEqual({ from: '2024-12-29', to: TODAY })
  })

  it('are those the person picked, and never later than the last one', () => {
    expect(spanOf('own', known, { from: '2026-11-01', to: '2026-11-30' }, TODAY)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    })
    expect(spanOf('own', known, { from: TODAY, to: TODAY }, YESTERDAY)).toEqual({ from: YESTERDAY, to: YESTERDAY })
    expect(spanOf('own', known, null, TODAY)).toEqual({ from: '2026-11-29', to: TODAY })
  })
})
