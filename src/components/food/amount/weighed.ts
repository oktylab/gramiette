import type { NutritionBasis } from '@/domain/food'
import type { T } from '@/i18n'

export type Weighed = 'sold' | 'prepared' | null

export const weighedAs = ({ basisUnit }: Pick<NutritionBasis, 'basisUnit'>): 'drink' | 'food' =>
  basisUnit === 'ml' ? 'drink' : 'food'

export function missingWords(weighed: Weighed, basis: Pick<NutritionBasis, 'basisUnit'>, t: T): string | null {
  if (weighed === 'prepared') return null
  return weighed === 'sold' ? t('food.weigh.missing') : t(`food.weigh.${weighedAs(basis)}`)
}
