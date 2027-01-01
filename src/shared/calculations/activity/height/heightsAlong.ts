import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { DrawnStep } from '@/shared/calculations/activity/engine/drawn'
import type { Place } from '@/shared/calculations/activity/engine/places'
import type { Said } from '@/shared/calculations/activity/way/said'
import { tenths } from '@/shared/utils/numbers'
import { heightsOf } from './heights'
import { saidAlong } from './heightSaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heightsAlong(steps: DrawnStep[], places: Place[], fixes: Fixes, { is }: Said): (number | null)[] {
  const sure = new Set(places.flatMap(({ i, isRough }) => (isRough ? [] : [i])))
  const all = saidAlong(fixes, steps, {
    isRead: (i) => sure.has(i),
    isElsewhere: (i) => is[i] === 'straight',
  })
  const heights = heightsOf(all)
  const by = new Map(all.flatMap(({ i }, k) => (i === null ? [] : [[i, heights[k] ?? null]])))
  return steps.map(({ i }) => {
    const height = by.get(i) ?? null
    return height === null ? null : tenths(height)
  })
}
