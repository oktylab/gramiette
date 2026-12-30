import { useMemo } from 'react'
import { useMotion } from '@/components/activity/motion/useMotion'
import type { Shown } from '@/components/activity/motion/MotionMark.const'
import type { ActivityKind, Track } from '@/domain/activity'
import type { Unsure } from '@/features/activity/map/way/WayDrawing'
import type { Live } from '@/rules/activity/liveWay'
import { unsureOf } from './unsureOf'
import type { Going } from './useGoing'

interface LiveWay {
  motion: Shown
  live: Live
  /** what all of it would be saved as */
  kind: ActivityKind
  track: Track | null
  /** the newest part, from the last place that counts to the dot */
  unsure: Unsure | null
}

// What the places of the phone come to so far, and how it is drawn.
export function useLiveWay({ item, isPaused }: Going): LiveWay {
  const { motion, live, fixes, way } = useMotion(item)
  return {
    motion,
    live,
    kind: way.kind ?? 'walk',
    track: way.track,
    unsure: useMemo(() => (isPaused ? null : unsureOf(fixes, way.track)), [fixes, way, isPaused]),
  }
}
