'use client'
import type { ReactElement } from 'react'
import { MAP_LAYER_IDS } from '@/config/offlineMap'
import { useApp } from '@/page/app/useApp'
import type { Area } from '@/page/map/offline/area'
import type { AreaNow } from '@/page/map/offline/areaState'
import { areaSizes } from '@/page/map/offline/known/areaSizes'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { AreaLayer } from './AreaLayer'
import { GetFoot } from './GetFoot'
import { useKnown } from './useKnown'

interface AreaCardProps {
  area: Area
  now: AreaNow
}

// How large a place is, how far it is, and the button for it.
export function AreaCard({ area, now: { state, progress } }: AreaCardProps): ReactElement {
  const { t } = useApp()
  const sizes = useKnown(areaSizes, area)
  const isOnItsWay = state === 'going' || state === 'waiting'
  return (
    <>
      <div className="act-layers">
        {MAP_LAYER_IDS.map((layer) => (
          <AreaLayer key={layer} layer={layer} size={sizes?.[layer] ?? null} progress={progress?.[layer] ?? null} />
        ))}
      </div>
      {isOnItsWay ? (
        <div className="sheet-foot">
          <button type="button" className="btn" onClick={() => void offlineMaps.stop(area.id)}>
            {t('act.area.stop')}
          </button>
        </div>
      ) : (
        <GetFoot area={area} sizes={state === 'missing' ? sizes : null} />
      )}
    </>
  )
}
