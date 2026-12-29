import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import type { NutrientItem } from '@/contracts/nutrients'
import { useApp } from '@/page/app/useApp'
import { nutrientAmount } from '@/features/progress/nutrientAmount'
import { knownOf } from '@/features/progress/nutrients/detail/knownOf'

interface NutrientValueProps {
  item: NutrientItem
}

export function NutrientValue({ item }: NutrientValueProps): ReactElement {
  const { t, fmt } = useApp()
  const { avg, reference, unit } = item
  const known = knownOf(item)
  // Before anything is logged it says what a day asks for.
  if (!item.judged.days) return <>{t('progress.of', { goal: nutrientAmount(reference, unit, fmt) })}</>
  if (known === 'unknown') return <>{t('progress.unknown')}</>
  if (known === 'atLeast') return <LeastText text={nutrientAmount(avg, unit, fmt)} isLeast />
  return <>{t('progress.nutr.of', { v: fmt.amount(avg), goal: fmt.amount(reference), unit })}</>
}
