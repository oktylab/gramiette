import type { ReactElement, ReactNode } from 'react'
import type { Eaten } from '@/components/nutrients/eaten'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { arcsOf, headlineOf } from './arcs'
import { DayShare } from './DayShare'
import { Plate } from './Plate'
import { PlateHeadline } from './PlateHeadline'
import { PlateMacros } from './PlateMacros'

interface DayPlateProps {
  eaten: Eaten
  targets: MacroTargets | null
  isOver: boolean
  children?: ReactNode
}

export function DayPlate({ eaten, targets, isOver, children }: DayPlateProps): ReactElement {
  const { user } = useApp()
  const { showCalories } = user.settings
  const kcal = eaten.totals.energy ?? 0
  const goal = targets?.energy
  return (
    <span className="day-plate">
      <span className="day-plate-in">
        <Plate arcs={arcsOf(eaten, targets)}>
          {showCalories && <PlateHeadline headline={headlineOf(kcal, goal, isOver)} eaten={eaten} />}
          {!showCalories && !!goal && <DayShare share={kcal / goal} />}
          {children}
        </Plate>
        <PlateMacros eaten={eaten} targets={targets} />
      </span>
    </span>
  )
}
