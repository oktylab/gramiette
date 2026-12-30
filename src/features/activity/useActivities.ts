import { activities, type ActivityLine, type GoingActivity } from '@/contracts/activities'
import { addDays } from '@/domain/days'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'
import { DAYS_SHOWN } from './useActivities.const'

export interface Activities {
  /** the newest first */
  list: ActivityLine[]
  /** null when nothing goes on */
  going: GoingActivity | null
  isHere: boolean
  error: ApiError | null
  retry: () => void
}

export function useActivities(): Activities {
  const today = localISO()
  const list = useAnswer(activities.list, { query: { from: addDays(today, -DAYS_SHOWN), to: addDays(today, 1) } })
  const going = useAnswer(activities.going, {})
  const failed = [list, going].find(({ data, error }) => error && !data)
  return {
    list: list.data?.items ?? [],
    going: going.data?.item ?? null,
    isHere: !!list.data && !!going.data,
    error: failed?.error ?? null,
    retry: () => void failed?.reload(),
  }
}
