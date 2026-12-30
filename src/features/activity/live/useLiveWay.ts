import { useMemo } from 'react'
import { useMotion } from '@/components/activity/motion/useMotion'
import type { Shown } from '@/components/activity/motion/MotionMark.const'
import type { ActivityKind } from '@/domain/activity'
import type { ShownWay } from '@/features/activity/map/way/shownWay'
import type { Unsure } from '@/features/activity/map/way/drawHere'
import type { Live } from '@/rules/activity/liveWay'
import { partsOf } from '@/rules/activity/partsOf'
import { unsureOf } from './unsureOf'
import type { Going } from './useGoing'

interface LiveWay {
  motion: Shown
  live: Live
  /** what all of it would be saved as */
  kind: ActivityKind
  way: ShownWay | null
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
    way: useMemo(() => {
      const { track, at } = way
      if (!track) return null
      const end = at.at(-1) ?? 0
      const parts = partsOf(fixes, way)
      // the newest end goes to the dot, which moves
      return { track, at, parts: isPaused ? parts : parts.filter(({ from }) => from < end) }
    }, [fixes, way, isPaused]),
    unsure: useMemo(() => (isPaused ? null : unsureOf(fixes, way.track)), [fixes, way, isPaused]),
  }
}
