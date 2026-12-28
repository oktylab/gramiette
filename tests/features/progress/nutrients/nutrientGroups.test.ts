import { describe, expect, it } from 'vitest'
import type { NutrientItem } from '@/contracts/nutrients'
import type { IntakeVerdict } from '@/domain/references'
import { nutrientGroups } from '@/features/progress/nutrients/nutrientGroups'
import { nutrientItem } from '../../../builders/nutrientItems'

const groupOf = (verdict: IntakeVerdict, avg: number, more?: Partial<NutrientItem>): string | undefined =>
  Object.entries(nutrientGroups([nutrientItem({ verdict, avg, ...more })])).find(([, items]) => items.length)?.[0]

describe('where a nutrient is listed', () => {
  it.each([
    ['low', 9, 'low'],
    ['low', 10, 'good'],
    ['between', 9, 'between'],
    ['good', 9, 'between'],
    ['good', 10, 'good'],
  ] as const)('%s with %d of 10 is under %s', (verdict, avg, group) => {
    expect(groupOf(verdict, avg)).toBe(group)
  })

  it.each(['high', 'no_excess_seen', 'collecting', 'unknown'] as const)('%s stays, whatever the amount', (verdict) => {
    expect(groupOf(verdict, 0)).toBe(verdict)
    expect(groupOf(verdict, 20)).toBe(verdict)
  })

  // Four weeks may lie under the sodium limit and this one above it, or the other way round.
  it.each([
    ['no_excess_seen', 10.1, 1, 'high'],
    ['no_excess_seen', 10, 1, 'no_excess_seen'],
    ['high', 9, 1, 'no_excess_seen'],
    ['no_excess_seen', 11, 0.3, 'high'],
    ['no_excess_seen', 0, 0.79, 'unknown'],
    ['no_excess_seen', 0, 0.8, 'no_excess_seen'],
    ['collecting', 20, 1, 'collecting'],
  ] as const)('a limit: %s with %d of 10, stated by %d, is under %s', (verdict, avg, coverage, group) => {
    expect(groupOf(verdict, avg, { limit: true, coverage })).toBe(group)
  })
})
