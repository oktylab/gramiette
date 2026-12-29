import { HILLS } from '@/config/map'
import type { AreaMark } from './area/AreaMarks'
import type { Place } from '@/rules/activity/distance'
import type { Drawn } from './way/WayDrawing'

// What the map shows, all of it, each time.
export interface MapView extends Drawn {
  /** px that something else lies on */
  covered: { top: number; bottom: number; right: number }
  /** stays with the dot instead of showing the whole way */
  isLive: boolean
  /** houses and hills stand up, and the map leans */
  is3d: boolean
  hasNames: boolean
}

// What the map tells the screen it is on.
export interface MapNews {
  /** somebody moved it by hand, or it is back */
  moved: (isMoved: boolean) => void
  /** the places over which a button floats */
  marked: (marks: AreaMark[]) => void
}

export const pointOf = ({ lat, lon }: Place): [number, number] => [lon, lat]
export const leanOf = ({ is3d }: MapView): number => (is3d ? HILLS.tilt : 0)
