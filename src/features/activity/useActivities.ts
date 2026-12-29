import { activities, type ActivityLine } from '@/contracts/activities'
import type { ActivityKind } from '@/domain/activity'
import { addDays } from '@/domain/days'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'

// What the tab looks back on: a year and a little.
const DAYS_SHOWN = 370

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
// The one of this kind before a moment, which the pale part of every picture shows.
export function lastOf(list: ActivityLine[], kind: ActivityKind, before?: string): ActivityLine | null {
  return list.find((item) => item.kind === kind && (!before || item.startedAt < before)) ?? null
}
