import type { WikiSlug } from '@/components/wiki/slugs.gen'
import type { NutrientHistory, NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import type { AmountDay } from '@/features/progress/amounts/amountColumns'
import { knownOf } from '@/features/progress/nutrients/knownOf'
import type { T } from '@/i18n'

export const FEW = 5

const ARTICLES: Partial<Record<DriCode, WikiSlug>> = {
  iron: 'iron',
  calcium: 'calcium-and-magnesium',
  magnesium: 'calcium-and-magnesium',
  vitamin_d: 'vitamin-d',
  sodium: 'sodium-and-potassium',
  potassium: 'sodium-and-potassium',
  iodine: 'iodine-and-selenium',
  selenium: 'iodine-and-selenium',
  caffeine: 'caffeine',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function doubtText(item: NutrientItem, t: T): string | null {
  const { verdict, judged, coverage } = item
  if (verdict === 'collecting') return t('progress.nutr.wait', { n: judged.days, of: judged.needed })
  if (verdict === 'unknown') return t('progress.nutr.coverage', { pct: Math.round(judged.coverage * 100) })
  if (knownOf(item) === 'whole') return null
  return t('progress.nutr.coverage', { pct: Math.round(coverage * 100) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientArticle(code: DriCode): WikiSlug {
  return ARTICLES[code] ?? 'how-to-read-your-micronutrients'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function referenceKey({
  own,
  limit,
}: NutrientItem): 'progress.nutr.yours' | 'progress.nutr.limit' | 'progress.of' {
  if (own) return 'progress.nutr.yours'
  return limit ? 'progress.nutr.limit' : 'progress.of'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toAmount({ date, amount, partial }: NutrientHistory['days'][number]): AmountDay {
  return { date, value: amount, isLeast: partial }
}
