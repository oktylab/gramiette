import { useSuspenseQuery } from '@tanstack/react-query'
import { type ReactElement, useMemo } from 'react'
import { ActivityAreaFoot } from './ActivityAreaFoot'
import { UiBar } from '@/frontend/components/ui'
import { MAP_LAYER_IDS } from '@/frontend/config/map/mapOffline'
import { useApp } from '@/frontend/hooks/app/useApp'
import { mapQueries } from '@/frontend/queries/mapQueries'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'
import type { MapArea } from '@/frontend/utils/map/mapArea'
import type { MapAreaNow } from '@/frontend/utils/map/mapAreaNow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaCardProps {
  area: MapArea
  now: MapAreaNow
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaCard({ area, now: { state, progress } }: ActivityAreaCardProps): ReactElement {
  const { t, fmt } = useApp()
  const { data: sizes } = useSuspenseQuery(useMemo(() => mapQueries.areaSizes(area), [area]))
  return (
    <>
      <div className="mb-20 grid gap-18">
        {MAP_LAYER_IDS.map((layer) => (
          <div key={layer} className="grid grid-cols-[1fr_auto] items-baseline gap-8">
            <span>{t(`activity.area.${layer}`)}</span>
            <span>{sizes && t('activity.area.about', { n: formatMegabytes(fmt, sizes[layer]) })}</span>
            <UiBar
              as={<div className="col-span-full" />}
              value={progress?.[layer].share ?? 0}
              max={1}
              label={t(`activity.area.${layer}`)}
            />
          </div>
        ))}
      </div>
      <ActivityAreaFoot area={area} state={state} sizes={sizes} />
    </>
  )
}
