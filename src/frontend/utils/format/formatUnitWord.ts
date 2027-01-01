import type { T } from '@/shared/i18n/language/translator'
import { FOOD_PORTION_WORDS_FR } from '@/frontend/config/foods/foodPortionWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function formatUnitWord(label: string, t: T): string {
  if (t('meta.locale') !== 'fr') return label
  return label.replace(
    /\b(?:reference serving|extra large|[a-z]+)\b/gi,
    (word) => FOOD_PORTION_WORDS_FR.get(word.toLowerCase()) ?? word,
  )
}
