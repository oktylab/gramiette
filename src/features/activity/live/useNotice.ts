import { useWay } from '@/components/activity'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { INTERVALS, recordingChoices } from '@/page/recording/choices'
import type { Notice } from '@/page/recording/places'

// The words of the notice that stays while a route is recorded, and those that are said. The phone fills in {n} and {min}.
export function useNotice(): (kind: ActivityKind) => Notice {
  const { t, user } = useApp()
  const { unit, unitM } = useWay()
  const spoken = unit === 'mi' ? 'mile' : 'km'
  return (kind) => {
    const { speaks, intervals } = recordingChoices.get()
    return {
      title: t(`act.kind.${kind}`),
      pause: t('act.pause'),
      resume: t('act.resume'),
      paused: t('act.paused'),
      unit,
      unitM,
      language: user.locale,
      sayFirst: speaks ? t(`act.voice.${spoken}.first`) : '',
      say: speaks ? t(`act.voice.${spoken}`) : '',
      ...INTERVALS[intervals],
      sayFast: t('act.voice.fast'),
      saySlow: t('act.voice.slow'),
    }
  }
}
