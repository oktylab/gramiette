import Skeleton from 'react-loading-skeleton'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ReactElement, ReactNode } from 'react'
import type { NutrientEaten } from '@/frontend/utils/nutrients/nutrientIsUnknown'
import { NutrientPlateMacros } from './NutrientPlateMacros'
import { NutrientPlateRing } from './NutrientPlateRing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NutrientDayPlateProps {
  eaten?: NutrientEaten
  targets?: MacroTargets | null
  isOver?: boolean
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientDayPlate({
  eaten,
  targets = null,
  isOver = false,
  children,
}: NutrientDayPlateProps): ReactElement {
  return (
    <span className="@container block">
      <span className="flex flex-wrap items-center justify-center gap-x-[clamp(12px,6cqi,20px)] gap-y-18">
        <span className="relative aspect-square w-[clamp(136px,56cqi,200px)] flex-none">
          {eaten ? (
            <NutrientPlateRing eaten={eaten} targets={targets} isOver={isOver}>
              {children}
            </NutrientPlateRing>
          ) : (
            <Skeleton circle height="100%" containerClassName="absolute inset-0 leading-none" />
          )}
        </span>
        <NutrientPlateMacros eaten={eaten} targets={targets} />
      </span>
    </span>
  )
}
