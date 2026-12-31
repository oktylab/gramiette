import type { ReactElement } from 'react'
import { UiBar, UiRow } from '@/frontend/components/ui'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressHelpingFoods } from './ProgressHelpingFoods'
import { progressKnown } from '@/frontend/features/progress/utils/nutrients/progressKnown'
import { ProgressNutrientValue } from './ProgressNutrientValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientRowProps {
  item: NutrientItem
  hasFoods?: boolean | undefined
  onPick?: (() => void) | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientRow({ item, hasFoods, onPick }: ProgressNutrientRowProps): ReactElement {
  const { t } = useApp()
  const { code, avg, reference } = item
  const name = t(`nutrient.${code}`)
  const way = onPick ? { onClick: onPick } : { href: `/nutrients/${code}` }
  return (
    <UiRow
      look="bar"
      title={name}
      subtitle={
        hasFoods && (
          <span className="line-clamp-2">
            <ProgressHelpingFoods code={code} />
          </span>
        )
      }
      value={<ProgressNutrientValue item={item} />}
      hasChevron
      {...way}
    >
      {progressKnown(item) === 'whole' && (
        <UiBar as={<div className="order-9 mb-4 basis-full" />} value={avg} max={reference} label={name} />
      )}
    </UiRow>
  )
}
