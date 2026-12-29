import type { ReactNode } from 'react'
import { type Goal, GoalLine } from './GoalLine'
import { bandPath, barPath, linePath } from './paths'
import { Plot, type PlotProps } from './Plot'
import { valueAxis } from './valueAxis'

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

interface Props extends PlotProps {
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

const WIDEST_PX = 24
const GAP_PX = 2
// Of a column's place, for wide and for thin columns.
const GAP = 0.35
const THIN_GAP = 0.3
const WIDE_PX = 8
const THIN_PX = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Amounts per day, week or month, from zero.
export function BarChart({ columns, level, goal, format, axis: short = format, ...plot }: Props): ReactNode {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function barWidth(slot: number): number {
  return Math.min(WIDEST_PX, Math.max(1, slot - gapOf(slot)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function gapOf(slot: number): number {
  if (slot > WIDE_PX) return Math.max(GAP_PX, slot * GAP)
  return slot > THIN_PX ? GAP_PX : slot * THIN_GAP
}
