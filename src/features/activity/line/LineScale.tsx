import type { ReactElement } from 'react'
import type { MapTheme } from '@/config/map'
import { fineMap } from '@/page/atlas/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { inkAlong, tunedInk } from '@/rules/map/ink'

const SWATCHES = [0, 0.25, 0.5, 0.75, 1]

export interface Scale {
  low: string
  high: string | null
  from: number
  to: number
}

interface LineScaleProps {
  theme: MapTheme
  scale: Scale
}

export function LineScale({ theme, scale: { low, high, from, to } }: LineScaleProps): ReactElement {
  const ink = tunedInk(theme, useStoredValue(fineMap))
  return (
    <p className="act-scale num">
      {low}
      <span aria-hidden="true">
        {SWATCHES.map((share) => (
          <i key={share} style={{ background: inkAlong(ink, from + (to - from) * share) }} />
        ))}
      </span>
      {high}
    </p>
  )
}
