import { useMemo } from 'react'
import { useApp } from '@/page/app/useApp'
import type { NoticeWords } from '@/page/atlas/offline/OfflineMaps'

export function useDownloadWords(): NoticeWords {
  const { t } = useApp()
  return useMemo(() => ({ going: t('act.area.going'), done: t('act.area.done'), full: t('act.area.full') }), [t])
}
