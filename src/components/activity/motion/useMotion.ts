import { useMemo } from 'react'
import type { GoingActivity } from '@/contracts/activities'
import type { Fixes } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { liveWays } from '@/page/recording/liveWays'
import { NO_FIXES } from '@/page/recording/places'
import { useNow } from '@/page/recording/useNow'
import { useRecorded } from '@/page/recording/useRecorded'
import { type Live, liveWay } from '@/rules/activity/liveWay'
import type { Way } from '@/rules/activity/wayOf'
import type { Shown } from './MotionMark.const'
import { useRecorderClock } from './useRecorderClock'

interface Moving {
  motion: Shown
  live: Live
  fixes: Fixes
  way: Way
}

// What goes on in this second, by the same rules as at the end. The one answer for its screen and for the pill on others.
export function useMotion(item: GoingActivity): Moving {
  const { id, startedAt, goingSince } = item
  const isPaused = goingSince === null
  const recorded = useRecorded(id)
  useRecorderClock(item, recorded)
  const now = useNow(!isPaused)
  const fixes = recorded.id === id ? recorded.fixes : NO_FIXES
  const way = useMemo(() => liveWays.of(id, fixes), [id, fixes])
  // paused, the strip stays as it was at the last place
  const at = isPaused ? (fixes.t.at(-1) ?? 0) : (now - Date.parse(startedAt)) / SECOND_MS
  const live = useMemo(() => liveWay(fixes, way, at, isPaused), [fixes, way, at, isPaused])
  return { motion: isPaused ? 'paused' : live.motion, live, fixes, way }
}
