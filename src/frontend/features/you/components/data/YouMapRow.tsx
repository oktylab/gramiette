import type { ReactElement } from 'react'
import { UiIconButton, UiPageLink, UiRowContent, UiSwipeRow, UiRowFrame, UiRowPart } from '@/frontend/components/ui'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { useApp } from '@/frontend/hooks/app/useApp'
import { areaNow, percentOf, sizeOf } from '@/frontend/utils/map/mapAreaNow'
import type { MapKeptArea } from '@/frontend/schemas/map/mapOffline'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMapRowProps { map: MapKeptArea }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMapRow({ map }: YouMapRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { state, progress } = areaNow(usePhoneOfflineMaps(), map)
  const name = map.name || t('you.maps')
  const size = t('you.maps.size', { n: formatMegabytes(fmt, sizeOf(map)) })
  const label = t('you.maps.delete', { name })

  function remove(): void {
    const putBack = mapOffline.remove(map.id)
    noticeToasts.show(t('you.maps.deleted'), { about: name, icon: 'trash', action: noticeUndo(t, putBack) })
  }

  return (
    <UiSwipeRow end={{ icon: 'trash', label, run: remove, isRemoval: true }}>
      <UiRowFrame canTap>
        <UiRowPart look="link" as={<UiPageLink href="/activity" onClick={() => mapPicked.shown.tell(map)} />}>
          <UiRowContent title={name} value={state === 'here' || !progress ? size : `${percentOf(progress)}%`} />
        </UiRowPart>
        <UiIconButton icon="trash" label={label} onClick={remove} />
      </UiRowFrame>
    </UiSwipeRow>
  )
}
