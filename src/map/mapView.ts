import type { MapTheme } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { Track } from '@/domain/activity'
import type { Handle } from '@/map/points/dotsOn'
import type { Passed } from '@/map/way/Glide'
import type { Area } from '@/page/atlas/offline/area'
import type { Whereabout } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/line/line'
import type { Part } from '@/rules/activity/parts/Judge'

export interface AreaPin {
  key: string
  area: Area
  box: HTMLElement
}

export type Hand = 'off' | 'ahead' | 'turned' | 'away' | 'sent'

export type Touched = { originalEvent?: Event }

export interface WayTouch {
  tapped: (id: number) => void
  shaped: (shaped: Shaped) => void
}

export interface MapView extends Drawn {
  track: Pick<Track, 'lat' | 'lon'> | null
  focus: Place[] | null
  touch: WayTouch | null
  covered: { top: number; bottom: number; right: number }
  isLive: boolean
  is3d: boolean
  hasNames: boolean
  hasHouses: boolean
}

export interface MapNews {
  moved: (hand: Hand) => void
  pinned: (pins: AreaPin[]) => void
}

export interface Mark {
  is: 'start' | 'end' | 'stop'
  place: Place
  id: number
  text: string | null
  took: number
}

export interface Bendable {
  line: { id: number; place: Place }[]
  isStart: boolean
  isEnd: boolean
  isGuess: boolean
  kept: number[]
}

export type Shaped =
  { did: 'moved'; dot: Handle; to: Place } | { did: 'added'; dot: Handle } | { did: 'removed'; dot: Handle }

export interface Stretch {
  from: number
  to: number
}

export interface Again {
  here: Whereabout
  leaps: number
  along: ReadonlyMap<number, number>
}

export interface Drawn {
  theme: MapTheme
  is3d: boolean
  fine: MapFine
  parts: Part[]
  raw: Place[]
  marks: Mark[]
  levels: ReadonlyMap<number, number> | null
  marked: Stretch | null
  isEdited: boolean
  bendable: Bendable | null
  at: Place | null
  again: Again | null
  unsure: Unsure | null
  isLive: boolean
}

export interface Unsure {
  places: Place[]
  doubts: number[]
  isSettling: boolean
  tail: Passed[]
}

export interface ShownWay {
  track: Track
  at: number[]
  parts: Part[]
  raw: Place[]
}
