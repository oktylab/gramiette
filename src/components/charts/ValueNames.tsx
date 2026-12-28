import type { ReactNode } from 'react'
import type { Geometry } from './geometry'

interface Props {
  ticks: number[]
  /** one for each tick */
  names: string[]
  g: Geometry
  /** of the whole chart, in px */
  width: number
}

// Of the text size: from the middle of a line of text to its foot.
const TO_FOOT = 0.35

// A hairline for each round value, with the value at its right end.
export function ValueNames({ ticks, names, g, width }: Props): ReactNode {
  return ticks.map((value, i) => (
    <g key={value}>
      <line x1={g.left} x2={g.right} y1={g.y(value)} y2={g.y(value)} className="plot-grid" />
      <text x={width} y={g.y(value) + g.font * TO_FOOT} textAnchor="end" fontSize={g.font} className="plot-t">
        {names[i]}
      </text>
    </g>
  ))
}
