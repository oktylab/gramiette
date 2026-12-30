import type { AreaMark } from './area/AreaMarks'
import type { Track } from '@/domain/activity'
import type { Place } from '@/rules/activity/distance'
import type { Drawn } from './way/WayDrawing'

// What a finger did to the map: nothing, turned or leaned it over, or moved it away from the dot.
export type Hand = 'off' | 'turned' | 'away' | 'sent'

export type Touched = { originalEvent?: Event }

// What a finger can do to a way that was gone.
export interface WayTouch {
  /** a tap: the number of what it was on, null for the map beside it, and where on the map it was */
  tapped: (id: number | null, isPoint: boolean, place: Place) => void
  /** the point that is taken was put here */
  put: (place: Place) => void
}

// What the map shows, all of it, each time.
export interface MapView extends Drawn {
  track: Pick<Track, 'lat' | 'lon'> | null
  /** what is looked at closely: the map goes there when this is another one. Null for the whole way */
  focus: Place[] | null
  touch: WayTouch | null
  /** px that something else lies on */
  covered: { top: number; bottom: number; right: number }
  /** stays with the dot instead of showing the whole way */
  isLive: boolean
  /** houses and hills stand up, and the map leans */
  is3d: boolean
  hasNames: boolean
  hasHouses: boolean
}

// What the map tells the screen it is on.
export interface MapNews {
  /** somebody moved it by hand, or it is back */
  moved: (isMoved: boolean) => void
  /** the places over which a button floats */
  marked: (marks: AreaMark[]) => void
}

export const pointOf = ({ lat, lon }: Place): [number, number] => [lon, lat]
export const leanOf = ({ is3d, fine }: MapView): number => (is3d ? fine.tilt : 0)
