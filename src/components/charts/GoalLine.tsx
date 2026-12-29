import type { ReactElement } from 'react'
import type { Geometry } from './plot/geometry'
import { ABOVE_PX } from './GoalLine.const'

export interface Goal {
  value: number
  name: string
}

// Dashed, with its name on it.
export function GoalLine({ goal, g }: { goal: Goal; g: Geometry }): ReactElement {
  const y = g.y(goal.value)
  return (
    <>
      <line x1={g.left} x2={g.right} y1={y} y2={y} className="plot-goal" />
      <text x={g.left} y={y - ABOVE_PX} fontSize={g.font} className="plot-t halo">
        {goal.name}
      </text>
    </>
  )
}
