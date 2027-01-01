import type { ReactElement } from 'react'
import { UiSheetFoot } from '@/frontend/components/ui'
import { useActivityAreaSizes } from '@/frontend/features/activity/hooks/map/useActivityAreaSizes'
import { useActivityDownloadWords } from '@/frontend/features/activity/hooks/map/useActivityDownloadWords'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppOffline } from '@/frontend/hooks/app/useAppOffline'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'
import type { MapArea } from '@/frontend/utils/map/mapArea'
import type { MapAreaState } from '@/frontend/utils/map/mapAreaNow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaFootProps {
  area: MapArea
  state: MapAreaState
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaFoot({ area, state }: ActivityAreaFootProps): ReactElement {
  const { t, fmt } = useApp()
  const { sizes } = useActivityAreaSizes(area)
  const words = useActivityDownloadWords()
  const isOffline = useAppOffline()
  if (state === 'going' || state === 'waiting')
    return <UiSheetFoot look="plain" label={t('activity.area.stop')} onGo={() => mapOffline.stop(area.id)} />
  if (isOffline) return <UiSheetFoot label={t('activity.area.offline')} isOff onGo={() => undefined} />
  const all = state === 'missing' && sizes && sizes.streets + sizes.houses + sizes.hills
  const label = all ? t('activity.area.getSize', { n: formatMegabytes(fmt, all) }) : t('activity.area.get')
  return <UiSheetFoot label={label} onGo={() => mapOffline.download(area, words)} />
}
