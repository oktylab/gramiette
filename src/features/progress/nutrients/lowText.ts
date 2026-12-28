import type { NutrientItem } from '@/contracts/nutrients'
import type { T } from '@/i18n'
import { nutrientGroups } from './nutrientGroups'

// "2 are low": as many as the Nutrients page lists.
export function lowText(items: NutrientItem[], t: T): string | null {
  const { length } = nutrientGroups(items).low
  return length ? t(length === 1 ? 'progress.low.one' : 'progress.low', { n: length }) : null
}
