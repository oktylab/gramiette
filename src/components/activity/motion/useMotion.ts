import { useEffect, useMemo, useRef, useState } from 'react'
import { activities, type GoingActivity } from '@/contracts/activities'
import type { Fixes } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { liveWays } from '@/page/recording/LiveWays'
import { NO_FIXES } from '@/page/recording/places'
import { type Recorded, recorder } from '@/page/recording/Recorder'
import { useRecorded } from '@/page/recording/useRecorded'
import { lostClock } from '@/rules/activity/line/clock'
import { type Live, liveWay } from '@/rules/activity/liveWay'
import type { Way } from '@/rules/activity/way/wayOf'
import type { Shown } from './looks'

interface Moving {
  motion: Shown
  live: Live
  fixes: Fixes
  way: Way
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useMotion(item: GoingActivity): Moving {
  const { id, startedAt, goingSince } = item
  const isPaused = goingSince === null
  const recorded = useRecorded(id)
  useRecorderClock(item, recorded)
  const now = useNow(!isPaused)
  const fixes = recorded.id === id ? recorded.fixes : NO_FIXES
  const way = useMemo(() => liveWays.of(id, fixes), [id, fixes])
  const at = isPaused ? (fixes.t.at(-1) ?? 0) : (now - Date.parse(startedAt)) / SECOND_MS
  const live = useMemo(() => liveWay(fixes, way, at, isPaused), [fixes, way, at, isPaused])
  return { motion: isPaused ? 'paused' : live.motion, live, fixes, way }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useRecorderClock(item: GoingActivity, { id: recordedId, clock }: Recorded): void {
  const { id, seconds, goingSince, startedAt } = item
  const isBusy = useRef(false)
  const isKnown = recordedId === id
  const isApart = isKnown && !!goingSince !== !!clock?.goingSince

  useEffect(() => {
    if (!isApart || isBusy.current) return
    isBusy.current = true
    const settle = async (): Promise<void> => {
      const { clock: known, fixes } = await recorder.settled(id)
      if (!!goingSince === !!known?.goingSince) return
      if (!known && (await recorder.places.allowed()) !== 'yes') return
      const right = known ?? lostClock({ seconds, goingSince, startedAt }, fixes.t.at(-1))
      const body = { seconds: Math.round(right.seconds), goingSince: right.goingSince }
      await ask(activities.clock, { params: { id }, body })
      invalidate(activities)
    }
    void settle().finally(() => {
      isBusy.current = false
    })
  }, [isApart, clock, id, seconds, goingSince, startedAt])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useNow(isGoing: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!isGoing) return
    const tick = (): void => setNow(Date.now())
    tick()
    const timer = setInterval(tick, SECOND_MS)
    return () => clearInterval(timer)
  }, [isGoing])
  return now
}
