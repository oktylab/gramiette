import type { ReactElement } from 'react'
import type { ChartGeometry } from '@/frontend/utils/charts/chartGeometry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartValueNamesProps {
  ticks: number[]
  names: string[]
  g: ChartGeometry
  width: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartValueNames({ ticks, names, g, width }: ChartValueNamesProps): ReactElement {
  return (
    <>
      {ticks.map((value, i) => (
        <g key={value}>
          <line
            x1={g.left}
            x2={g.right}
            y1={g.y(value)}
            y2={g.y(value)}
            className="stroke-hairline [shape-rendering:crispEdges]"
          />
          <text x={width} y={g.y(value) + g.font * 0.35} textAnchor="end" fontSize={g.font} className="fill-label-2">
            {names[i]}
          </text>
        </g>
      ))}
    </>
  )
}
