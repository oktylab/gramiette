import type { Editing } from '@/features/activity/edit/useEditing'
import type { PictureOf } from '@/features/activity/map/useMapView'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import type { SavedWay } from '@/features/activity/parts/useParts'
import type { Replay } from '@/features/activity/replay/useReplay'

interface Seen {
  way: SavedWay
  editing: Editing
  replay: Replay | null
  /** the place that a finger reads on a graph */
  at: number | null
}

// What the map shows of a way that is over: all of it, what is being put right, or how it was while it was gone.
export function pictureOf({ way, editing, replay, at }: Seen): Omit<PictureOf, 'room'> {
  if (replay) return { way: replay.way, unsure: replay.unsure, again: replay.again, isLive: true }
  const whole = { way, began: way.recordedAt }
  if (!editing.isOpen) return { ...whole, at: at === null ? null : (placesOf(way.track)[at] ?? null) }
  const { edge, marked, focus, bendable, touch } = editing
  return { ...whole, at: edge, marked, focus, bendable, touch }
}
