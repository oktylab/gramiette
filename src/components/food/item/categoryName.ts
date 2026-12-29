import { FOOD_GROUPS } from '@/domain/foodGroups'
import type { T } from '@/i18n'

// A shelf of the food tables in the reader's language; a category somebody typed stays as it is.
export function categoryName(t: T, category: string): string {
  const group = FOOD_GROUPS.find((name) => name === category)
  return group ? t(`foods.cat.${group}`) : category
}
