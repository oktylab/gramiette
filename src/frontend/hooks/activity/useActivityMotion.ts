import { useActivityClockMatch } from './useActivityClockMatch'
import { useEffect, useMemo, useState } from 'react'
import type { GoingActivity } from '@/shared/schemas/activity/activities'
import { recorderLiveWays } from '@/frontend/services/recorder/RecorderLiveWays'
import { noFixes } from '@/shared/calculations/activity/line/fixes'
import { usePhoneRecorded } from '@/frontend/hooks/phone/usePhoneRecorded'
import { secondsOn } from '@/frontend/utils/activity/activityClock'
import type { ActivityNow } from '@/frontend/utils/activity/activityNow'
import type { ActivityPath } from '@/frontend/utils/activity/activityPath'
import type { Headings } from '@/shared/schemas/activity/recordings'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { ActivityShown } from '@/frontend/config/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Moving {
  motion: ActivityShown
  live: ActivityNow
  path: ActivityPath
  fixes: Fixes
  headings: () => Headings
  sensors: readonly string[]
  now: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMotion(item: GoingActivity): Moving {
  const { id, startedAt, goingSince } = item
  const isPaused = goingSince === null
  const recorded = usePhoneRecorded(item)
  useActivityClockMatch(item, recorded)
  const none = useMemo(() => noFixes(), [])
  const [now, setNow] = useState(() => Date.now())
  const fixes = recorded.id === id ? recorded.fixes : none
  const secondOf = (moment: number): number => (moment - Date.parse(startedAt)) / 1000
  const at = isPaused ? (fixes.t.at(-1) ?? 0) : secondOf(now)
  const wentOn = recorded.clock?.goingSince ?? goingSince
  const tenthOf = (moment: string): number => Math.floor(secondOf(Date.parse(moment)) * 10) / 10
  const goesSince = isPaused ? null : Math.max(tenthOf(goingSince), tenthOf(wentOn ?? goingSince))
  const clock = secondsOn(item, new Date(now))
  const { path, ...live } = useMemo(
    () => recorderLiveWays.of(id).at(fixes, { now: at, goesSince, clock }),
    [id, fixes, at, goesSince, clock],
  )

  useEffect(() => {
    if (isPaused) return
    const tick = (): void => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [isPaused])

  return {
    motion: isPaused ? 'paused' : live.motion,
    live,
    path,
    fixes,
    headings: recorded.headings,
    sensors: recorded.sensors,
    now: at,
  }
}
