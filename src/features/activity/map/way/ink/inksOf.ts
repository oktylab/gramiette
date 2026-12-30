import { alongInks, levelInks } from '@/features/activity/map/line/levelInks'
import { tunedInk } from './tunedInk'
import type { Drawn } from '@/features/activity/map/way/WayDrawing'
import type { Levels } from '@/features/activity/map/way/lines/wayStrokes'

// The inks of the line: how fast or how high, else how far along the way it is.
export function inksOf({ theme, fine, levels }: Drawn, along: ReadonlyMap<number, number>): Levels {
  const ink = tunedInk(theme, fine)
  return levels ? { of: levels, inks: levelInks(ink) } : { of: along, inks: alongInks(ink) }
}
