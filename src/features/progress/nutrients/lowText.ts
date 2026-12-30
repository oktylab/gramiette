import type { NutrientItem } from '@/contracts/nutrients'
import type { T } from '@/i18n'
import { nutrientGroups } from './nutrientGroups'

export function lowText(items: NutrientItem[], t: T): string | null {
  const { length } = nutrientGroups(items).low
  return length ? t(length === 1 ? 'progress.low.one' : 'progress.low', { n: length }) : null
}
