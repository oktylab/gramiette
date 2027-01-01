import type { ReactElement } from 'react'
import { UiRow, UiPanel } from '@/frontend/components/ui'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import type { DriCode } from '@/shared/enums/nutrients'
import { nutrientAmount } from '@/frontend/features/progress/utils/charts/progressAmountColumns'
import { useApp } from '@/frontend/hooks/app/useApp'
import { nutrientArticle } from '@/frontend/features/progress/utils/nutrients/progressNutrientWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientFactsProps {
  code: DriCode
  item: NutrientItem | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientFacts({ code, item }: ProgressNutrientFactsProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <UiPanel>
      {item?.ul && <UiRow title={t('progress.nutr.ul')} value={nutrientAmount(item.ul, item.unit, fmt)} />}
      <UiRow title={t('progress.nutr.wiki')} href={`/wiki/${nutrientArticle(code)}`} hasChevron />
    </UiPanel>
  )
}
