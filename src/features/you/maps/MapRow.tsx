'use client'
import type { ReactElement } from 'react'
import { IconButton, Row, SwipeRow } from '@/components/ui'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { areaNow } from '@/page/map/offline/areaState'
import { megabytes } from '@/page/map/offline/megabytes'
import { type OfflineMap, offlineMaps, percentOf, sizeOf } from '@/page/map/offline/OfflineMaps'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'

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
      <Row title={name} value={state === 'here' || !progress ? size : `${percentOf(progress)}%`}>
        <IconButton icon="trash" label={label} onClick={remove} />
      </Row>
    </SwipeRow>
  )
}
