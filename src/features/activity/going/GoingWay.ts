import type { Shown } from '@/components/activity/motion/MotionMark.const'
import type { ActivityKind } from '@/domain/activity'
import type { Live } from '@/rules/activity/liveWay'
import type { DrawnLive } from './drawnLive'

// A way that goes on: now, out of what the phone says, or again, out of what it had said. Whoever shows one asks no further.
export interface GoingWay extends DrawnLive {
  motion: Shown
  live: Live
  /** what all of it so far would be saved as */
  kind: ActivityKind
  /** the day, for the weight somebody had */
  date: string
  isPaused: boolean
  pause: () => void
  resume: () => void
}
