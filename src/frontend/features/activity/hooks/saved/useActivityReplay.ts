import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { activityRun, type ActivityRun } from '@/frontend/features/activity/services/activityRun'
import type { ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import type { MapAgain } from '@/frontend/schemas/map/mapView'
import { eventNeverChanges } from '@/frontend/services/events/eventNeverChanges'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import type { Activity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityReplay extends ActivityGoingWay, Pick<ActivityRun, 'playing' | 'track' | 'parts'> {
  second: number
  speed: number
  again: MapAgain
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Replayed {
  replay: ActivityReplay | null
  start: () => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityReplay(item: Activity): Replayed {
  const [run, setRun] = useState<ActivityRun | null>(null)
  const playing = run?.playing ?? null
  const played = useSyncExternalStore(
    playing?.subscribe ?? eventNeverChanges,
    () => playing?.now() ?? null,
    () => null,
  )
  const seen = useDeferredValue(played)
  const then = useMemo(() => run && seen && run.live.at(seen.second), [run, seen])
  const [here, leaps] = [then?.here, seen?.leaps ?? 0]
  const again = useMemo(() => (run && here ? { here, leaps, along: run.along } : null), [run, here, leaps])

  useEffect(() => {
    if (!playing) return
    const rest = (): void => {
      if (document.hidden) playing.pause()
    }
    document.addEventListener('visibilitychange', rest)
    const done = navigationLayers.add(() => setRun(null))
    return () => {
      document.removeEventListener('visibilitychange', rest)
      playing.pause()
      done()
    }
  }, [playing])

  function start(): void {
    const next = activityRun(item)
    next?.playing.play()
    setRun(next)
  }
  function replayOf(): ActivityReplay | null {
    if (!run || !played || !then || !again) return null
    const { track, parts } = run
    const { second, speed, isGoing } = played
    const clock = { isPaused: !isGoing, pause: run.playing.pause, resume: run.playing.play }
    const { kind, date } = item
    return { ...then, ...clock, kind, date, playing: run.playing, track, parts, second, speed, again }
  }
  return { replay: replayOf(), start, close: () => setRun(null) }
}
