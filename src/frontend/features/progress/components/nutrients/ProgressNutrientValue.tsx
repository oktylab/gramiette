import type { ReactElement } from 'react'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import { nutrientAmount } from '@/frontend/features/progress/utils/charts/progressAmountColumns'
import { useApp } from '@/frontend/hooks/app/useApp'
import { progressKnown } from '@/frontend/features/progress/utils/nutrients/progressKnown'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientValueProps {
  item: NutrientItem
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientValue({ item }: ProgressNutrientValueProps): ReactElement {
  const { t, fmt } = useApp()
  const { avg, reference, unit } = item
  const known = progressKnown(item)
  if (known === 'unknown') return <>{nutrientAmount(reference, unit, fmt)}</>
  if (known === 'atLeast') return <NutrientLeastText text={nutrientAmount(avg, unit, fmt)} isLeast />
  return <>{t('progress.nutr.of', { v: fmt.amount(avg), goal: fmt.amount(reference), unit })}</>
}
