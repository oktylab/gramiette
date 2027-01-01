import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { formatCap } from '@/frontend/utils/format/formatCap'
import { dateTicks, namePlace } from '@/frontend/utils/charts/chartDateTicks'
import type { ChartGeometry } from '@/frontend/utils/charts/chartGeometry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartDateNamesProps {
  dates: string[]
  g: ChartGeometry
  height: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartDateNames({ dates, g, height }: ChartDateNamesProps): ReactElement {
  const { fmt } = useApp()
  const room = Math.floor((g.right - g.left) / (g.font * 5))
  return (
    <>
      {dateTicks(dates, room).map(({ i, kind }) => {
        const name = formatCap(
          fmt.date(dates[i] ?? '', kind === 'day' ? { day: 'numeric', month: 'short' } : { month: 'short' }),
        )
        return (
          <text
            key={i}
            {...namePlace(name, i, dates.length, g)}
            y={height - g.font * 0.3}
            fontSize={g.font}
            className="fill-label-2"
          >
            {name}
          </text>
        )
      })}
    </>
  )
}
