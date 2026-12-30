import type { Track } from '@/domain/activity'
import type { Part } from '@/rules/activity/partsOf'

// A way with all that is drawn of it.
export interface ShownWay {
  track: Track
  /** for each place of the line, its number among those of the phone */
  at: number[]
  parts: Part[]
}
