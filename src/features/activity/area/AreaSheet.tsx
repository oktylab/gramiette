'use client'
import { type ReactElement, useEffect } from 'react'
import { Sheet, Waits } from '@/components/ui'
import { sayHeight } from '@/features/activity/panel/sayHeight'
import type { Area } from '@/page/atlas/offline/area'
import { areaNow } from '@/page/atlas/offline/areaNow'
import { useOfflineMaps } from '@/page/atlas/offline/useOfflineMaps'
import { AreaCard } from './AreaCard'
import { AreaTitle } from './AreaTitle'

interface AreaSheetProps {
  area: Area
  onClose: () => void
}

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
