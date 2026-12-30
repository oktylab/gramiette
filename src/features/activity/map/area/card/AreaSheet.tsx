'use client'
import { type ReactElement, useEffect } from 'react'
import { Sheet, Waits } from '@/components/ui'
import type { Area } from '@/page/map/offline/area'
import { areaNow } from '@/page/map/offline/areaState'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'
import { sayHeight } from '@/features/activity/map/fine/sayHeight'
import { AreaCard } from './AreaCard'
import { AreaTitle } from './AreaTitle'

interface AreaSheetProps {
  area: Area
  onClose: () => void
}

// A place that is not on the phone. Another one waits anew, so that nothing of the one before stands over it.
export function AreaSheet({ area, onClose }: AreaSheetProps): ReactElement {
  const offline = useOfflineMaps()
  const now = areaNow(offline, area)
  const name = offline.maps.find(({ id }) => id === area.id)?.name
  const isHere = now.state === 'here'

  useEffect(() => {
    if (isHere) onClose()
  }, [isHere, onClose])

  const title = (
    <Waits key={area.id} name="activity.area.name">
      <AreaTitle area={area} />
    </Waits>
  )
  return (
    <Sheet open onClose={onClose} title={name || title} isBeside>
      <div ref={sayHeight} className="act-tune">
        <Waits key={area.id} name="activity.area" isLive>
          <AreaCard area={area} now={now} />
        </Waits>
      </div>
    </Sheet>
  )
}
