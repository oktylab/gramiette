import { useMemo } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { MapNoticeWords } from '@/frontend/services/map/offline/MapOffline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityDownloadWords(): MapNoticeWords {
  const { t } = useApp()
  return useMemo(
    () => ({ going: t('activity.area.going'), done: t('activity.area.done'), full: t('activity.area.full') }),
    [t],
  )
}
