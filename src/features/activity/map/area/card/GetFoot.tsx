'use client'
import type { ReactElement } from 'react'
import { SheetFoot } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useOffline } from '@/page/app/useOffline'
import type { Area } from '@/page/map/offline/area'
import type { Sizes } from '@/page/map/offline/known/areaSize'
import { megabytes } from '@/page/map/offline/megabytes'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { useDownloadWords } from '@/features/activity/map/area/useDownloadWords'

interface GetFootProps {
  area: Area
  /** null while they are not known, and for the rest of one that was begun */
  sizes: Sizes | null
}

export function GetFoot({ area, sizes }: GetFootProps): ReactElement {
  const { t, fmt } = useApp()
  const words = useDownloadWords()
  const isOffline = useOffline()
  if (isOffline) return <SheetFoot label={t('act.area.offline')} isOff onGo={() => null} />
  const all = sizes && sizes.streets + sizes.houses + sizes.hills
  const label = all ? t('act.area.getSize', { n: megabytes(fmt, all) }) : t('act.area.get')
  return <SheetFoot label={label} onGo={() => offlineMaps.download(area, words)} />
}
