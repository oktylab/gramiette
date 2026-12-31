import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { RecorderNotice } from '@/frontend/services/recorder/recorderPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityNotice(): RecorderNotice {
  const { t, user } = useApp()
  const { unit, unitM } = useActivityWayText()
  return {
    title: t('activity.recording'),
    pause: t('activity.pause'),
    resume: t('activity.resume'),
    paused: t('activity.live.paused'),
    unit,
    unitM,
    language: user.locale,
  }
}
