import type { ActivityScale } from '@/frontend/features/activity/utils/graph/activityLineLevels'
import type { ReactElement } from 'react'
import type { MapTheme } from '@/frontend/config/map/map'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { inkAlong, tunedInk } from '@/frontend/utils/map/mapInk'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityLineScaleProps {
  theme: MapTheme
  scale: ActivityScale
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityLineScale({ theme, scale: { low, high, from, to } }: ActivityLineScaleProps): ReactElement {
  const ink = tunedInk(theme, useAppStoredValue(storageValues.fineMap))
  return (
    <p className="flex items-center gap-7 text-15 font-620 whitespace-nowrap text-label tabular-nums text-shadow-halo short:group-data-up/act:hidden">
      {low}
      <span aria-hidden="true" className="flex items-center">
        {[0, 0.25, 0.5, 0.75, 1].map((share) => (
          <i key={share} className="h-7 w-11" style={{ background: inkAlong(ink, from + (to - from) * share) }} />
        ))}
      </span>
      {high}
    </p>
  )
}
