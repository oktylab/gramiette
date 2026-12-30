'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { IconButton, RowContent, SwipeRow } from '@/components/ui'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { areaNow } from '@/page/map/offline/areaState'
import { megabytes } from '@/page/map/offline/megabytes'
import { type OfflineMap, offlineMaps, percentOf, sizeOf } from '@/page/map/offline/OfflineMaps'
import { shownArea } from '@/page/map/offline/shownArea'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'

// A tap shows it on the map.
export function MapRow({ map }: { map: OfflineMap }): ReactElement {
  const { t, fmt } = useApp()
  const { state, progress } = areaNow(useOfflineMaps(), map)
  const name = map.name || t('you.maps')
  const size = t('you.maps.size', { n: megabytes(fmt, sizeOf(map)) })
  const label = t('you.maps.delete', { name })

  function remove(): void {
    const putBack = offlineMaps.remove(map.id)
    toast(t('you.maps.deleted'), { about: name, icon: 'trash', action: undoAction(t, putBack) })
  }

  return (
    <SwipeRow onDelete={remove} deleteLabel={label}>
      <div className="lrow tap">
        <Link className="lrow-go" href="/activity" onClick={() => shownArea.show(map)}>
          <RowContent title={name} value={state === 'here' || !progress ? size : `${percentOf(progress)}%`} />
        </Link>
        <IconButton icon="trash" label={label} onClick={remove} />
      </div>
    </SwipeRow>
  )
}
