import type { T } from '@/i18n'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

// What the person puts on the scale of a food whose label states only the finished product; null until they said it.
export type Weighed = 'sold' | 'prepared' | null

// Values per 100 ml are those of a drink; a soup or a mash may state its own per 100 g.
export const weighedAs = ({ basisUnit }: Pick<NutritionBasis, 'basisUnit'>): 'drink' | 'food' =>
  basisUnit === 'ml' ? 'drink' : 'food'

// What a grey button says is missing; null once the values are the right ones.
export function missingWords(weighed: Weighed, basis: Pick<NutritionBasis, 'basisUnit'>, t: T): string | null {
  if (weighed === 'prepared') return null
  return weighed === 'sold' ? t('food.weigh.missing') : t(`food.weigh.${weighedAs(basis)}`)
}
