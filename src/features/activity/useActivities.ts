import { activities, type ActivityLine } from '@/contracts/activities'
import type { ActivityDetail, ActivityKind } from '@/domain/activity'
import { addDays } from '@/domain/days'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'

// What the tab looks back on: two years, the longest that can be asked for at once. The records are the best of them.
const DAYS_SHOWN = 729

export interface Activities {
  /** the newest first */
  list: ActivityLine[]
  /** null when nothing goes on */
  going: ActivityLine | null
  isHere: boolean
  error: ApiError | null
  retry: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The one of this kind before a moment, which the pale part of every picture shows. One that was ended before anything
// was counted has nothing to show.
export function lastOf(list: ActivityLine[], kind: ActivityKind, before?: string): ActivityLine | null {
  return (
    list.find((item) => item.kind === kind && isCounted(item.detail) && (!before || item.startedAt < before)) ?? null
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isCounted(detail: ActivityDetail): boolean {
  switch (detail.way) {
    case 'gym':
      return detail.exercises.some(({ sets }) => sets.length)
    case 'reps':
      return detail.sets.length > 0
    case 'rounds':
      return detail.rounds.length > 0
    case 'pool':
      return detail.lengths > 0
    case 'mill':
    case 'route':
      return true
  }
}
