import { useWay } from '@/components/activity'
import { useApp } from '@/page/app/useApp'
import type { Notice } from '@/page/recording/places'

// The words of the notice that stays while a way is recorded.
export function useNotice(): Notice {
  const { t, user } = useApp()
  const { unit, unitM } = useWay()
  return {
    title: t('act.recording'),
    pause: t('act.pause'),
    resume: t('act.resume'),
    paused: t('act.live.paused'),
    unit,
    unitM,
    language: user.locale,
  }
}
