import type { ActivityLine } from '@/contracts/activities'
import type { ActivityDetail, ActivityKind } from '@/domain/activity'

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
