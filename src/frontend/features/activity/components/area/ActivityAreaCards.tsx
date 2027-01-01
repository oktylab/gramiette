import { type ReactElement, useMemo } from 'react'
import Skeleton from 'react-loading-skeleton'
import { useActivityAreaSizes } from '@/frontend/features/activity/hooks/map/useActivityAreaSizes'
import { MAP_LAYER_IDS, type MapLayerId } from '@/frontend/config/map/mapOffline'
import { useApp } from '@/frontend/hooks/app/useApp'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'
import type { MapArea } from '@/frontend/utils/map/mapArea'
import type { MapAreaNow } from '@/frontend/utils/map/mapAreaNow'
import { activityAreaPlaces } from '@/frontend/features/activity/services/ActivityAreaPlaces'
import { ActivityAreaPicture } from './ActivityAreaPicture'
import { ActivityAreaRing } from './ActivityAreaRing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaCardsProps {
  area: MapArea
  now: MapAreaNow
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaCards({ area, now: { progress } }: ActivityAreaCardsProps): ReactElement {
  const { t, fmt } = useApp()
  const place = useMemo(() => activityAreaPlaces.another(), [])
  const { sizes, isWaiting } = useActivityAreaSizes(area)
  const shareOf = (layer: MapLayerId): number => progress?.[layer].share ?? 0
  return (
    <ul className="mb-24 grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.5em),1fr))] gap-12">
      {MAP_LAYER_IDS.map((layer) => (
        <li key={layer} className="min-w-0">
          <div
            role="progressbar"
            aria-label={t(`activity.area.${layer}`)}
            aria-valuenow={Math.round(100 * shareOf(layer))}
            className="relative mb-6 h-118 rounded-card short:h-84"
          >
            <span className="absolute inset-0 rounded-card border-4 border-card-3" />
            <ActivityAreaPicture layer={layer} place={place} share={shareOf(layer)} />
            <ActivityAreaRing share={shareOf(layer)} />
          </div>
          <b className="block px-2 font-600">{t(`activity.area.${layer}`)}</b>
          <span className="block min-h-[1.4em] px-2 text-15 text-label-2 tabular-nums">
            {isWaiting ? (
              <Skeleton width="3em" />
            ) : (
              sizes && t('activity.area.about', { n: formatMegabytes(fmt, sizes[layer]) })
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
