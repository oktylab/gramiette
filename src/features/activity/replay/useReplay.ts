import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { Activity } from '@/contracts/activities'
import type { GoingWay } from '@/features/activity/card/drawnLive'
import type { Again } from '@/map/mapView'
import { openThings } from '@/page/gestures/pages/openThings'
import type { Playing } from './Playing'
import { NOT_PLAYING, type Run, runOf } from './runOf'

export interface Replay extends GoingWay, Pick<Run, 'playing' | 'track' | 'parts'> {
  second: number
  speed: number
  again: Again
}

interface Replayed {
  replay: Replay | null
  start: () => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useEndsWithPage(playing: Playing | null, end: (none: null) => void): void {
  useEffect(() => {
    if (!playing) return
    const rest = (): void => {
      if (document.hidden) playing.pause()
    }
    document.addEventListener('visibilitychange', rest)
    const done = openThings.add(() => end(null))
    return () => {
      document.removeEventListener('visibilitychange', rest)
      playing.pause()
      done()
    }
  }, [playing, end])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useReplay(item: Activity): Replayed {
  const [run, setRun] = useState<Run | null>(null)
  const { subscribe, now } = run?.playing ?? NOT_PLAYING
  const played = useSyncExternalStore(subscribe, now, NOT_PLAYING.now)
  const seen = useDeferredValue(played)
  const then = useMemo(() => run && seen && run.live.at(seen.second), [run, seen])
  const [here, leaps] = [then?.here, seen?.leaps ?? 0]
  const again = useMemo(() => (run && here ? { here, leaps, along: run.along } : null), [run, here, leaps])
  useEndsWithPage(run?.playing ?? null, setRun)

  function start(): void {
    const next = runOf(item)
    next?.playing.play()
    setRun(next)
  }
  function replayOf(): Replay | null {
    if (!run || !played || !then || !again) return null
    const { playing, track, parts } = run
    const { second, speed, isGoing } = played
    const clock = { isPaused: !isGoing, pause: playing.pause, resume: playing.play }
    return { ...then, ...clock, kind: item.kind, date: item.date, playing, track, parts, second, speed, again }
  }
  return { replay: replayOf(), start, close: () => setRun(null) }
}
