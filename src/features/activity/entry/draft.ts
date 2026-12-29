import { ACTIVITY_LIMITS, FIRST_MINUTES } from '@/config/activity'
import type { ActivityAdd, ActivityChange, ActivityLine } from '@/contracts/activities'
import { type ActivityDetail, type ActivityKind, WAY_OF } from '@/domain/activity'
import { hundredths, tenths } from '@/domain/numbers'
import { momentOn, timeOf } from '@/page/format/days'
import { doneSets } from '@/rules/activity/doneSets'
import { firstDetail } from '@/rules/activity/firstDetail'

// An activity as it stands in the form.
export interface Draft {
  kind: ActivityKind
  name: string
  day: string
  /** HH:MM */
  time: string
  minutes: number | null
  /** in the person's unit */
  far: number | null
  detail: ActivityDetail
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A new one is as long as the last of its kind, and has just ended.
export function newDraft(kind: ActivityKind, day: string, last: ActivityLine | null): Draft {
  const minutes = Math.round((last?.seconds ?? 0) / 60) || FIRST_MINUTES
  const time = timeOf(new Date(Date.now() - minutes * 60_000))
  return { kind, name: '', day, time, minutes, far: null, detail: firstDetail(kind, last?.detail ?? null) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf(item: ActivityLine, unitM: number): Draft {
  const { kind, name, date: day, startedAt, seconds, distanceM, detail } = item
  const far = distanceM === null ? null : hundredths(distanceM / unitM)
  const time = timeOf(new Date(startedAt))
  return { kind, name: name ?? '', day, time, minutes: tenths(seconds / 60), far, detail }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where a machine or the person knows the distance better than the app.
export function asksDistance({ kind }: Draft): boolean {
  return WAY_OF[kind] === 'mill' || WAY_OF[kind] === 'route'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addedOf(draft: Draft, unitM: number): ActivityAdd {
  const { kind, name, day, time, far, detail } = draft
  return {
    kind,
    name: name.trim() || null,
    date: day,
    startedAt: momentOn(day, time).toISOString(),
    seconds: secondsOf(draft),
    distanceM: far ? far * unitM : null,
    detail: doneSets(detail),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only what is another one now, so that a time that was not touched keeps its seconds.
export function changesOf(before: Draft, draft: Draft, unitM: number): ActivityChange {
  const { name, day, time, minutes, far, detail } = draft
  const isMoved = day !== before.day || time !== before.time
  return {
    ...(name !== before.name && { name: name.trim() || null }),
    ...(isMoved && { date: day, startedAt: momentOn(day, time).toISOString() }),
    ...(minutes !== before.minutes && { seconds: secondsOf(draft) }),
    ...(detail !== before.detail && { detail: doneSets(detail) }),
    ...(far !== before.far && { distanceM: far ? far * unitM : null }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function secondsOf({ minutes }: Draft): number {
  return Math.min(ACTIVITY_LIMITS.seconds, Math.round((minutes ?? 0) * 60))
}
