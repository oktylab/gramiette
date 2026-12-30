'use client'
import type { ReactElement } from 'react'
import { IconButton, PageLink, RowContent, SwipeRow } from '@/components/ui'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { areaNow } from '@/page/atlas/offline/areaNow'
import { percentOf, sizeOf } from '@/page/atlas/offline/percentOf'
import { type OfflineMap, offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { shownArea } from '@/page/atlas/offline/pickedAreas'
import { useOfflineMaps } from '@/page/atlas/offline/useOfflineMaps'
import { megabytes } from '@/page/format/megabytes'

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
        <PageLink className="lrow-go" href="/activity" onClick={() => shownArea.tell(map)}>
          <RowContent title={name} value={state === 'here' || !progress ? size : `${percentOf(progress)}%`} />
        </PageLink>
        <IconButton icon="trash" label={label} onClick={remove} />
      </div>
    </SwipeRow>
  )
}
