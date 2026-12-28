import type { DaySchedule } from '@/config/settings/dayTargets'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

interface TrainingDaysForm {
  conf: DaySchedule
  set: (change: Partial<DaySchedule>) => void
}

export function useTrainingDays(): TrainingDaysForm {
  const { user } = useApp()
  const save = usePrefs()
  const conf = user.settings.dayTargets
  return { conf, set: (change) => void save({ settings: { dayTargets: { ...conf, ...change } } }) }
}
