import type { ReactNode } from 'react'
import type { Geometry } from './geometry'
import { linePath, type Values } from './paths'

export interface Line {
  values: Values
  /** ink when absent; protein, carbs and fat have their own */
  color?: string
  /** what has not happened yet: as planned, or if all goes on as now */
  ahead?: 'plan' | 'now' | undefined
}

const DOT_PX = 4

// A single value makes no line, so it is a dot.
export function LineShape({ line: { values, color, ahead }, g }: { line: Line; g: Geometry }): ReactNode {
  const known = values.flatMap((value, i) => (value === null ? [] : [{ value, i }]))
  const [only] = known
  if (only && known.length === 1) {
    const style = color ? { fill: color } : undefined
    return <circle cx={g.x(only.i)} cy={g.y(only.value)} r={DOT_PX} className="plot-one" style={style} />
  }
  const style = color ? { stroke: color } : undefined
  return (
    <path d={linePath(values, g.x, g.y)} className={ahead ? `plot-line ahead ${ahead}` : 'plot-line'} style={style} />
  )
}
