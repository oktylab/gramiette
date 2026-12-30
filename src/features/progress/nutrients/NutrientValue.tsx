import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import type { NutrientItem } from '@/contracts/nutrients'
import { nutrientAmount } from '@/features/progress/amounts/amountColumns'
import { useApp } from '@/page/app/useApp'
import { knownOf } from './knownOf'

interface NutrientValueProps {
  item: NutrientItem
}

export function NutrientValue({ item }: NutrientValueProps): ReactElement {
  const { t, fmt } = useApp()
  const { avg, reference, unit } = item
  const known = knownOf(item)
  if (known === 'unknown') return <>{nutrientAmount(reference, unit, fmt)}</>
  if (known === 'atLeast') return <LeastText text={nutrientAmount(avg, unit, fmt)} isLeast />
  return <>{t('progress.nutr.of', { v: fmt.amount(avg), goal: fmt.amount(reference), unit })}</>
}
