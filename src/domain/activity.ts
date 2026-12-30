// What the app tells from the way somebody went. Another kind, one that is no way, gets a table and a screen of its own. How
// fast somebody was on foot is no kind: every stretch counts by its own speed.
export const ACTIVITY_KINDS = ['foot', 'bike'] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

// What 2.0.0 and those before it called them, in the files people kept.
export const OLDER_KINDS: Record<string, ActivityKind> = { walk: 'foot', run: 'foot', cycle: 'bike' }

// About a hundred metres of a way: how far, how many seconds on the move, and how many metres higher at its end.
export type Stretch = [metres: number, seconds: number, rise: number]

// The line that was gone, one list for each figure: far smaller than one object for each place.
export interface Track {
  v: 1
  /** seconds since the start, breaks included */
  t: number[]
  lat: number[]
  lon: number[]
  /** metres above the sea; null where the phone did not know */
  h: (number | null)[]
  /** where it begins again after a break: nothing was gone between these places and the ones before them */
  after: number[]
  /** the phone felt the pressure of the air, which tells a flight of stairs */
  air: boolean
  /** steps that the person said were gone all the time, however slow they look */
  moved?: number[] | undefined
}

// One street of the map, or a piece of one. Two that meet have a corner in common.
export interface StreetLine {
  /** what the map calls it: primary, minor, path */
  kind: string
  lat: number[]
  lon: number[]
}

// As the phone gives them, before anything is judged.
export interface Fixes {
  /** seconds since the start */
  t: number[]
  lat: number[]
  lon: number[]
  /** metres above the sea */
  h: (number | null)[]
  /** metres, how far off the place may be */
  acc: number[]
  /** hPa, from phones that measure the air */
  air: (number | null)[]
  /** m/s as the satellites feel it, which wanders less than the places do; null where the phone does not say */
  speed: (number | null)[]
  /** degrees from north that the phone pointed to; not there where nobody kept them */
  heading?: (number | null)[] | undefined
  /** metres above the sea of the ground under each place, as the map had it then; not there without a map */
  ground?: (number | null)[] | undefined
  /** the places that came first after a break */
  after: number[]
  /** only the line of it was kept, as versions up to 1.1 did, and this is where its heights are from */
  line?: 'air' | 'satellites' | undefined
  /** the streets of the map around the way, as they were then: the line leans on them */
  streets?: StreetLine[] | undefined
  /** so many places at either end that the phone never said: they are there while somebody edits, for what they add */
  room?: number | undefined
}

// What the person can say a stretch of the way was: gone as the phone says, one place, a straight line between its ends, or
// nothing of the way at all.
export const STRETCH_IS = ['gone', 'stop', 'straight', 'break'] as const
export type StretchIs = (typeof STRETCH_IS)[number]

interface Over {
  /** places of the phone, both included. Those of a part that was added are below 0, or after the last */
  from: number
  to: number
}

// What a stretch was. A later one lies over an earlier.
export interface Told extends Over {
  /** `recorded`: as the app read it, whatever was said before */
  is: StretchIs | 'recorded'
  /** on a straight line: the one place it goes through, which the person put there */
  put?: { at: number; lat: number; lon: number } | undefined
  /** the person knows: it goes on over a pause, and a line they drew is as sure as a measured one */
  sure?: true | undefined
}

// How long a stretch took. What lies before it was so much earlier, or what comes after it so much later.
export interface Timed extends Over {
  is: 'took'
  seconds: number
  moves: 'before' | 'after'
  /** somebody was on the move all that time */
  sure?: true | undefined
}

// The person knows better. The places stay as the phone gave them, and this lies over them.
export type Correction = Told | Timed

// A clock that can stand still: what is counted so far, and since when it runs again.
export interface ActivityClock {
  seconds: number
  /** null while it stands */
  goingSince: string | null
}
