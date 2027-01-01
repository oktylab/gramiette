import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ReactElement, ReactNode } from 'react'
import type { NutrientEaten } from '@/frontend/utils/nutrients/nutrientIsUnknown'
import { useApp } from '@/frontend/hooks/app/useApp'
import { arcsOf, headlineOf } from '@/frontend/utils/nutrients/nutrientArcs'
import { NutrientDayShare } from './NutrientDayShare'
import { NutrientPlateHeadline } from './NutrientPlateHeadline'
import { NutrientRingArc } from './NutrientRingArc'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NutrientPlateRingProps {
  eaten: NutrientEaten
  targets: MacroTargets | null
  isOver: boolean
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientPlateRing({ eaten, targets, isOver, children }: NutrientPlateRingProps): ReactElement {
  const { showCalories } = useApp().user.settings
  const kcal = eaten.totals.energy ?? 0
  const goal = targets?.energy
  return (
    <>
      <svg className="size-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        {arcsOf(eaten, targets).map((arc) => (
          <NutrientRingArc key={arc.id} arc={arc} />
        ))}
      </svg>
      <span className="absolute inset-[14%] flex flex-col items-center justify-center text-center">
        {showCalories && <NutrientPlateHeadline headline={headlineOf(kcal, goal, isOver)} eaten={eaten} />}
        {!showCalories && !!goal && <NutrientDayShare share={kcal / goal} />}
        {children}
      </span>
    </>
  )
}
