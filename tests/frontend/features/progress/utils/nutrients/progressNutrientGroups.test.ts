import { describe, expect, it as base } from 'vitest'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import type { IntakeVerdict } from '@/shared/enums/references'
import { nutrientGroups } from '@/frontend/features/progress/utils/nutrients/progressNutrientGroups'
import { nutrientItem } from '../../../../../plugins/builders/nutrientItems'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'groupOf',
  () =>
    (verdict: IntakeVerdict, avg: number, more?: Partial<NutrientItem>): string | undefined => {
      const groups = nutrientGroups([nutrientItem({ verdict, avg, ...more })])
      return Object.entries(groups).find(([, items]) => items.length)?.[0]
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('nutrientGroups, where a nutrient is listed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['low', 9, 'low'],
    ['low', 10, 'good'],
    ['between', 9, 'between'],
    ['good', 9, 'between'],
    ['good', 10, 'good'],
  ] as const)('%s with %d of 10 is under %s', ([verdict, avg, group], { groupOf }) => {
    expect(groupOf(verdict, avg)).toBe(group)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['high', 'no_excess_seen', 'collecting', 'unknown'] as const)(
    '%s stays, whatever the amount',
    (verdict, { groupOf }) => {
      expect(groupOf(verdict, 0)).toBe(verdict)
      expect(groupOf(verdict, 20)).toBe(verdict)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['no_excess_seen', 10.1, 1, 'high'],
    ['no_excess_seen', 10, 1, 'no_excess_seen'],
    ['high', 9, 1, 'no_excess_seen'],
    ['no_excess_seen', 11, 0.3, 'high'],
    ['no_excess_seen', 0, 0.79, 'unknown'],
    ['no_excess_seen', 0, 0.8, 'no_excess_seen'],
    ['collecting', 20, 1, 'collecting'],
  ] as const)(
    'a limit: %s with %d of 10, stated by %d, is under %s',
    ([verdict, avg, coverage, group], { groupOf }) => {
      expect(groupOf(verdict, avg, { limit: true, coverage })).toBe(group)
    },
  )
})
