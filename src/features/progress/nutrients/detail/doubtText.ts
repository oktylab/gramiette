import type { NutrientItem } from '@/contracts/nutrients'
import type { T } from '@/i18n'
import { knownOf } from './knownOf'

export function doubtText(item: NutrientItem, t: T): string | null {
  const { verdict, judged, coverage } = item
  if (verdict === 'collecting') return t('progress.nutr.wait', { n: judged.days, of: judged.needed })
  if (verdict === 'unknown') return t('progress.nutr.coverage', { pct: Math.round(judged.coverage * 100) })
  if (knownOf(item) === 'whole') return null
  return t('progress.nutr.coverage', { pct: Math.round(coverage * 100) })
}
