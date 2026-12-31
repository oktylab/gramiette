import { useActivityClockMatch } from './useActivityClockMatch'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { useEffect, useMemo, useState } from 'react'
import type { GoingActivity } from '@/shared/schemas/activity/activities'
import { recorderLiveWays } from '@/frontend/services/recorder/RecorderLiveWays'
import { activityNoFixes } from '@/frontend/utils/activity/activityWithLines'
import { usePhoneRecorded } from '@/frontend/hooks/phone/usePhoneRecorded'
import { type ActivityLive, activityLiveWay } from '@/frontend/utils/activity/activityLiveWay'
import type { ActivityWay } from '@/shared/calculations/activity/way/way'
import type { ActivityShown } from '@/frontend/config/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Moving {
  motion: ActivityShown
  live: ActivityLive
  fixes: Fixes
  way: ActivityWay
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMotion(item: GoingActivity): Moving {
  const { id, startedAt, goingSince } = item
  const isPaused = goingSince === null
  const recorded = usePhoneRecorded(id)
  useActivityClockMatch(item, recorded)
  const none = useMemo(() => activityNoFixes(), [])
  const [now, setNow] = useState(() => Date.now())
  const fixes = recorded.id === id ? recorded.fixes : none
  const way = useMemo(() => recorderLiveWays.of(id, fixes), [id, fixes])
  const at = isPaused ? (fixes.t.at(-1) ?? 0) : (now - Date.parse(startedAt)) / 1000
  const live = useMemo(() => activityLiveWay(fixes, way, at, isPaused), [fixes, way, at, isPaused])

  useEffect(() => {
    if (isPaused) return
    const tick = (): void => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [isPaused])

  return { motion: isPaused ? 'paused' : live.motion, live, fixes, way }
}
