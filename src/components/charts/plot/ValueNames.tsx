import type { ReactElement } from 'react'
import type { Geometry } from './geometry'

const VALUES_TO_FOOT = 0.35

interface ValueNamesProps {
  ticks: number[]
  names: string[]
  g: Geometry
  width: number
}

export function ValueNames({ ticks, names, g, width }: ValueNamesProps): ReactElement {
  return (
    <>
      {ticks.map((value, i) => (
        <g key={value}>
          <line x1={g.left} x2={g.right} y1={g.y(value)} y2={g.y(value)} className="plot-grid" />
          <text
            x={width}
            y={g.y(value) + g.font * VALUES_TO_FOOT}
            textAnchor="end"
            fontSize={g.font}
            className="plot-t"
          >
            {names[i]}
          </text>
        </g>
      ))}
    </>
  )
}
