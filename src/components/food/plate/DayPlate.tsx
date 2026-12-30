import type { ReactElement, ReactNode } from 'react'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { DayShare } from './DayShare'
import type { Eaten } from './eaten'
import { headlineOf } from './headline'
import { Plate } from './Plate'
import { PlateHeadline } from './PlateHeadline'
import { PlateMacros } from './PlateMacros'
import { arcsOf } from './ring/arcsOf'

interface DayPlateProps {
  /** nothing while it is still being read: it is as high then as it is later */
  eaten: Eaten | null
  targets: MacroTargets | null
  /** nothing more will be eaten on it: a day of the past, or a usual one */
  isOver: boolean
  /** a word more under the number */
  children?: ReactNode
}

// The one picture of what a day came to, wherever one is shown: the ring with its number, and the three macros beside it.
export function DayPlate({ eaten, targets, isOver, children }: DayPlateProps): ReactElement {
  const { user } = useApp()
  const { showCalories } = user.settings
  const kcal = eaten?.totals.energy ?? 0
  const goal = targets?.energy
  return (
    <span className="day-plate">
      <span className="day-plate-in">
        <Plate arcs={arcsOf(eaten, targets)}>
          {eaten && showCalories && <PlateHeadline headline={headlineOf(kcal, goal, isOver)} eaten={eaten} />}
          {eaten && !showCalories && !!goal && <DayShare share={kcal / goal} />}
          {children}
        </Plate>
        <PlateMacros eaten={eaten} targets={targets} />
      </span>
    </span>
  )
}
