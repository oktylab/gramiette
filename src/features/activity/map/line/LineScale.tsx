import type { ReactElement } from 'react'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { tunedInk } from '@/features/activity/map/way/ink/tunedInk'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { inkAlong } from './levelInks'
import { SWATCHES } from './LineScale.const'

// What the inks of the line stand for.
export interface Scale {
  low: string
  /** null where all of the way is the same */
  high: string | null
  /** the inks that the line has, from 0 to 1 */
  from: number
  to: number
}

interface LineScaleProps {
  theme: MapTheme
  scale: Scale
}

// When, how fast or how high each ink of the line is.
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
