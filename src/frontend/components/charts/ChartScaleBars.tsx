import type { ChartScaleBar } from '@/frontend/schemas/chartFrame'
import type { ReactElement } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartScaleBarsProps {
  bars: (ChartScaleBar | null)[]
  width: number
  size: { heightPx: number; edgePx: number; barPx: number }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartScaleBars({ bars, width, size }: ChartScaleBarsProps): ReactElement {
  const { heightPx, edgePx, barPx } = size
  const each = (width - 2 * edgePx) / bars.length
  return (
    <>
      {bars.map((bar, i) => {
        if (!bar) return null
        const high = Math.max(barPx, bar.share * (heightPx - 2 * edgePx))
        const box = {
          x: edgePx + (i + 0.5) * each - barPx / 2,
          y: (heightPx - high) / 2,
          width: barPx,
          height: high,
          rx: barPx / 2,
        }
        if (bar.isHollow) return <rect key={i} {...box} className="fill-none stroke-[1.25]" stroke={bar.ink} />
        return <rect key={i} {...box} fill={bar.ink} />
      })}
    </>
  )
}
