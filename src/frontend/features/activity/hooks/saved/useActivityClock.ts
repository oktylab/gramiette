import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { useApp } from '@/frontend/hooks/app/useApp'
import { momentOf } from '@/frontend/features/activity/utils/edit/activityTimeShift'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityClock(
  way: Pick<ActivitySavedWay, 'recordedAt' | 'moments'>,
): (from: number, to?: number) => string {
  const { t, fmt } = useApp()
  const at = (id: number): string => fmt.time(momentOf(way, id))
  return (from, to = from) => {
    const [began, ended] = [at(from), at(to)]
    return began === ended ? began : t('activity.edit.when', { from: began, to: ended })
  }
}
