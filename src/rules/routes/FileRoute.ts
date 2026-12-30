import type { ActivityKind, Fixes } from '@/domain/activity'

// An activity out of a file of another app.
export interface FileRoute {
  /** the other app's own, so that the same one is never there twice; null where the file has none */
  id: string | null
  /** moments, in ms */
  start: number
  end: number
  /** null where the file does not say, or says something this app has no name for */
  kind: ActivityKind | null
  /** what the file says itself; null where it does not */
  distanceM: number | null
  /** without any place when it has no route */
  fixes: Fixes
}
