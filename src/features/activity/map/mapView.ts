import type { AreaPin } from './area/onMap/AreaPins'
import type { Track } from '@/domain/activity'
import type { FogStyle } from '@/page/map/choices'
import type { Place } from '@/rules/activity/distance'
import type { Shaped } from './way/points/Handles'
import type { Drawn } from './way/WayDrawing'

// What a finger did to the map: nothing, turned or leaned it over, or moved it away from the dot.
export type Hand = 'off' | 'turned' | 'away' | 'sent'

export type Touched = { originalEvent?: Event }

// What a finger can do to a way that is put right.
export interface WayTouch {
  /** a tap on it: the number of the place it was on */
  tapped: (id: number) => void
  /** a dot of its line was moved, made or taken away */
  shaped: (shaped: Shaped) => void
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
  /** over all that is not on the phone */
  isFoggy: boolean
  fog: FogStyle
}

// What the map tells the screen it is on.
export interface MapNews {
  /** somebody moved it by hand, or it is back */
  moved: (isMoved: boolean) => void
  /** the places over which a button floats */
  pinned: (pins: AreaPin[]) => void
}

export const pointOf = ({ lat, lon }: Place): [number, number] => [lon, lat]
export const leanOf = ({ is3d, fine }: MapView): number => (is3d ? fine.tilt : 0)
