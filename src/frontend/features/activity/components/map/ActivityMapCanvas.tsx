import 'maplibre-gl/dist/maplibre-gl.css'
import { createPortal } from 'react-dom'
import { type ReactElement, useState, useSyncExternalStore } from 'react'
import { ActivityHereButton } from './ActivityHereButton'
import { ActivityMapSheet } from './ActivityMapSheet'
import { UiIconButton } from '@/frontend/components/ui'
import { ActivityAreaButton } from '@/frontend/features/activity/components/area/ActivityAreaButton'
import { ActivityAreaSheet } from '@/frontend/features/activity/components/area/ActivityAreaSheet'
import { useActivityFloor } from '@/frontend/features/activity/hooks/map/useActivityFloor'
import { useActivityHeldMap } from '@/frontend/features/activity/hooks/map/useActivityHeldMap'
import { useActivityResumeDownloads } from '@/frontend/features/activity/hooks/map/useActivityResumeDownloads'
import { useApp } from '@/frontend/hooks/app/useApp'
import { UiSheetFloor } from '@/frontend/hooks/ui/useUiOpenSheet'
import type { MapView } from '@/frontend/schemas/map/mapView'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMapCanvasProps {
  view: MapView
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMapCanvas({ view }: ActivityMapCanvasProps): ReactElement {
  const { t } = useApp()
  const { box, hand, pins, tap } = useActivityHeldMap(view)
  const [isChoosing, setIsChoosing] = useState(false)
  const chosen = useSyncExternalStore(mapPicked.chosen.subscribe, mapPicked.chosen.now, () => null)
  const floor = useActivityFloor()
  useActivityResumeDownloads()

  return (
    <>
      <div ref={box} className="absolute inset-0" />
      <div className="absolute top-[calc(var(--spacing-safe-t)+12px)] right-(--beside) z-1 grid gap-10 group-data-[size=editing]/act:top-[calc(var(--spacing-safe-t)+66px)]">
        {!view.isEdited && (
          <UiIconButton
            look="float"
            icon="layers"
            label={t('activity.map')}
            isExpanded={isChoosing}
            onClick={() => setIsChoosing(!isChoosing)}
          />
        )}
        <ActivityHereButton view={view} hand={hand} onClick={tap} />
      </div>
      {pins.map((pin) => createPortal(<ActivityAreaButton pin={pin} />, pin.box, pin.key))}
      <UiSheetFloor value={floor}>
        {chosen && <ActivityAreaSheet area={chosen} onClose={() => mapPicked.chosen.tell(null)} />}
        <ActivityMapSheet isOpen={isChoosing} onClose={() => setIsChoosing(false)} />
      </UiSheetFloor>
    </>
  )
}
