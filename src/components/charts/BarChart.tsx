import type { ReactElement } from 'react'
import { type Goal, GoalLine } from './GoalLine'
import { bandPath, barPath, linePath } from './paths'
import { Plot, type PlotProps } from './plot/Plot'
import { valueAxis } from './plot/valueAxis'
import { barWidth } from './barWidth'

export interface Column {
  /** null: nothing is known, nothing is drawn */
  value: number | null
  /** drawn back: it does not count, or it is not the point */
  quiet?: boolean
}

export interface Level {
  value: number
  sd: number
}

interface BarChartProps extends PlotProps {
  /** one for each date */
  columns: Column[]
  /** another amount to hold the columns against, with how sure it is; null where it is not known */
  level?: (Level | null)[] | undefined
  goal?: Goal | null | undefined
  /** a value in words */
  format: (value: number) => string
  /** a shorter one for the axis */
  axis?: ((value: number) => string) | undefined
}

// Amounts per day, week or month, from zero.
export function BarChart({ columns, level, goal, format, axis: short = format, ...plot }: BarChartProps): ReactElement {
  const low = level?.map((one) => one && one.value - one.sd) ?? []
  const high = level?.map((one) => one && one.value + one.sd) ?? []
  const axis = valueAxis([...columns.map(({ value }) => value), ...high, goal?.value], { zero: true })
  return (
    <Plot {...plot} axis={axis} format={short}>
      {(g) => (
        <>
          {columns.map(({ value, quiet }, i) => {
            if (value === null) return null
            const width = barWidth(g.slot)
            const path = barPath(g.x(i) - width / 2, width, g.y(Math.max(0, value)), g.y(0))
            return <path key={plot.dates[i]} d={path} className={quiet ? 'plot-bar quiet' : 'plot-bar'} />
          })}
          {level && (
            <>
              <path d={bandPath(low, high, g.x, g.y)} className="plot-band over" />
              <path
                d={linePath(
                  level.map((one) => one && one.value),
                  g.x,
                  g.y,
                )}
                className="plot-line level"
              />
            </>
          )}
          {goal && <GoalLine goal={goal} g={g} />}
        </>
      )}
    </Plot>
  )
}
