import type { ReactElement } from 'react'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { UiBar, UiFigure } from '@/frontend/components/ui'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import { nutrientAmount } from '@/frontend/features/progress/utils/charts/progressAmountColumns'
import { progressKnown } from '@/frontend/features/progress/utils/nutrients/progressKnown'
import { useApp } from '@/frontend/hooks/app/useApp'
import { doubtText, referenceKey } from '@/frontend/features/progress/utils/nutrients/progressNutrientWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAverageFigureProps {
  item: NutrientItem
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAverageFigure({ item }: ProgressAverageFigureProps): ReactElement {
  const { t, fmt } = useApp()
  const { avg, reference, unit } = item
  const known = progressKnown(item)
  const goal = nutrientAmount(reference, unit, fmt)
  const doubt = doubtText(item, t)
  return (
    <>
      <UiFigure>
        {known === 'unknown' ? (
          goal
        ) : (
          <NutrientLeastText text={nutrientAmount(avg, unit, fmt)} isLeast={known === 'atLeast'} />
        )}
      </UiFigure>
      {known !== 'unknown' && (
        <>
          <div className="mt-12">
            <UiBar value={avg} max={reference} />
          </div>
          <p className="mt-8 text-14/1.42 text-label-2 tabular-nums">{t(referenceKey(item), { goal })}</p>
        </>
      )}
      {doubt && <p className="mt-4 text-14/1.42 text-label-2 tabular-nums">{doubt}</p>}
    </>
  )
}
