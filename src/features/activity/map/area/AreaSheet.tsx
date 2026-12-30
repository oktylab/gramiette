'use client'
import { type ReactElement, useEffect } from 'react'
import { Sheet } from '@/components/ui'
import { MAP_LAYER_IDS } from '@/config/offlineMap'
import { useApp } from '@/page/app/useApp'
import type { Area } from '@/page/map/offline/area'
import { areaNow } from '@/page/map/offline/areaState'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'
import { sayHeight } from '@/features/activity/map/fine/sayHeight'
import { AreaLayer } from './AreaLayer'
import { GetFoot } from './GetFoot'
import { useAreaName } from './useAreaName'
import { useGuess } from './useGuess'

interface AreaSheetProps {
  area: Area
  onClose: () => void
}

// A place that is not on the phone: how large it is, and how far it is.
export function AreaSheet({ area, onClose }: AreaSheetProps): ReactElement {
  const { t } = useApp()
  const offline = useOfflineMaps()
  const sizes = useGuess(area)
  const { state, progress } = areaNow(offline, area)
  const near = useAreaName(area)
  const name = offline.maps.find(({ id }) => id === area.id)?.name || near
  const isOnItsWay = state === 'going' || state === 'waiting'

  useEffect(() => {
    if (state === 'here') onClose()
  }, [state, onClose])

  return (
    <Sheet open onClose={onClose} title={name || t('act.map')} isBeside>
      <div ref={sayHeight} className="act-tune act-layers">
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
    </Sheet>
  )
}
