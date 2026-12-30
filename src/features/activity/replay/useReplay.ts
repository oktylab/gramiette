import { useDeferredValue, useMemo, useState, useSyncExternalStore } from 'react'
import type { Activity } from '@/contracts/activities'
import type { GoingWay } from '@/features/activity/going/GoingWay'
import type { Again } from '@/features/activity/map/way/WayDrawing'
import { type Run, runOf } from './runOf'
import { NOT_PLAYING } from './useReplay.const'
import { useEndsWithPage } from './useEndsWithPage'

export interface Replay extends GoingWay, Pick<Run, 'playing' | 'track' | 'parts'> {
  second: number
  speed: number
  again: Again
}

export interface Replayed {
  /** null while nobody replays it */
  replay: Replay | null
  start: () => void
  close: () => void
}

// A way that is over, gone again as it was.
export function useReplay(item: Activity): Replayed {
  const [run, setRun] = useState<Run | null>(null)
  const { subscribe, now } = run?.playing ?? NOT_PLAYING
  const played = useSyncExternalStore(subscribe, now, NOT_PLAYING.now)
  // a finger on the scale is faster than the line can be read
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
