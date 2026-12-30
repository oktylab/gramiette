'use client'
import type { ReactElement } from 'react'
import { SheetFoot } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useOffline } from '@/page/app/useOffline'
import type { Area } from '@/page/atlas/offline/area'
import type { Sizes } from '@/page/atlas/offline/areaSizes'
import { offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { megabytes } from '@/page/format/megabytes'
import { useDownloadWords } from './useDownloadWords'

interface GetFootProps {
  area: Area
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
