import type { ReactElement } from 'react'
import type { Geometry } from './geometry'
import { TO_FOOT } from './ValueNames.const'

interface ValueNamesProps {
  ticks: number[]
  /** one for each tick */
  names: string[]
  g: Geometry
  /** of the whole chart, in px */
  width: number
}

// A hairline for each round value, with the value at its right end.
export function ValueNames({ ticks, names, g, width }: ValueNamesProps): ReactElement {
  return (
    <>
      {ticks.map((value, i) => (
        <g key={value}>
          <line x1={g.left} x2={g.right} y1={g.y(value)} y2={g.y(value)} className="plot-grid" />
          <text x={width} y={g.y(value) + g.font * TO_FOOT} textAnchor="end" fontSize={g.font} className="plot-t">
            {names[i]}
          </text>
        </g>
      ))}
    </>
  )
}
