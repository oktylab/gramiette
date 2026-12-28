import type { ReactNode } from 'react'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import type { TableData } from './ChartTable'
import { type Goal, GoalLine } from './GoalLine'
import { type Line, LineShape } from './LineShape'
import { bandPath, type Values } from './paths'
import { Plot, type PlotProps } from './Plot'
import type { Readout } from './readout'
import { valueAxis } from './valueAxis'

interface Props extends Omit<PlotProps, 'readout' | 'table'>, Partial<Pick<PlotProps, 'readout' | 'table'>> {
  /** the first one in ink; its values have a place for every date, like all others */
  lines: Line[]
  /** single readings */
  dots?: Values | undefined
  /** what is not certain, as an area */
  bands?: { low: Values; high: Values }[] | undefined
  /** left out when it is too far off to share a scale */
  goal?: Goal | null | undefined
  /** a value in words */
  format: (value: number) => string
  /** a shorter one for the axis */
  axis?: ((value: number) => string) | undefined
  /** the smallest height of the axis */
  least?: number | undefined
  /** the axis starts at zero */
  zero?: boolean | undefined
}

const DOT_PX = 2.5

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Something over time. Without a readout and a table of its own it says the date and the value of the first line.
export function LineChart(props: Props): ReactNode {
  const { t, fmt } = useApp()
  const { label, dates, lines, dots = [], bands = [], format, axis: short = format, least = 0, zero, height } = props
  const all = [...lines.map(({ values }) => values), dots, ...bands.flatMap(({ low, high }) => [low, high])]
  const drawn = all.flat().filter((value) => value !== null)
  const goal = props.goal && isNear(props.goal.value, drawn, least) ? props.goal : null
  const first = lines[0]?.values ?? []
  const day = (i: number): string => cap(fmt.date(dates[i] ?? '', { weekday: 'short', day: 'numeric', month: 'short' }))
  const say = (i: number): Readout | null => {
    const value = first[i] ?? null
    return value === null ? null : { when: day(i), rows: [{ value: format(value) }] }
  }
  const table = (): TableData => ({
    columns: [t('common.date'), label],
    rows: dates.flatMap((date, i) => {
      const value = first[i] ?? null
      return value === null ? [] : [[cap(fmt.date(date)), format(value)]]
    }),
  })
  return (
    <Plot
      label={label}
      dates={dates}
      axis={valueAxis([...drawn, goal?.value], { least, zero })}
      format={short}
      readout={props.readout ?? say}
      table={props.table ?? table()}
      height={height}
    >
      {(g) => (
        <>
          {bands.map(({ low, high }, k) => (
            <path key={k} d={bandPath(low, high, g.x, g.y)} className="plot-band" />
          ))}
          {goal && <GoalLine goal={goal} g={g} />}
          {dots.map(
            (value, i) =>
              value !== null && <circle key={dates[i]} cx={g.x(i)} cy={g.y(value)} r={DOT_PX} className="plot-dot" />,
          )}
          {lines.map((line, k) => (
            <LineShape key={k} line={line} g={g} />
          ))}
        </>
      )}
    </Plot>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// No further away than the values are high.
function isNear(goal: number, drawn: number[], least: number): boolean {
  if (!drawn.length) return false
  const [low, high] = [Math.min(...drawn), Math.max(...drawn)]
  return Math.max(low - goal, goal - high) <= Math.max(high - low, least)
}
