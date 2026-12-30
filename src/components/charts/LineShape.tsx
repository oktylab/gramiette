import type { ReactElement } from 'react'
import type { Geometry } from '@/components/charts/plot/geometry'
import { linePath } from './linePath'
import type { Values } from './values'

const SHAPE_DOT_PX = 4

export interface Line {
  values: Values
  color?: string
  isAhead?: boolean
}

export function LineShape({ line: { values, color, isAhead }, g }: { line: Line; g: Geometry }): ReactElement {
  const known = values.flatMap((value, i) => (value === null ? [] : [{ value, i }]))
  const [only] = known
  if (only && known.length === 1) {
    const style = color ? { fill: color } : undefined
    return <circle cx={g.x(only.i)} cy={g.y(only.value)} r={SHAPE_DOT_PX} className="plot-one" style={style} />
  }
  const style = color ? { stroke: color } : undefined
  return <path d={linePath(values, g.x, g.y)} className={isAhead ? 'plot-line ahead' : 'plot-line'} style={style} />
}
