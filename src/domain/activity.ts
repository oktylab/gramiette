// What the app tells from the way somebody went. Another kind, one that is no way, gets a table and a screen of its own.
export const ACTIVITY_KINDS = ['walk', 'run', 'cycle'] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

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
  /** the height comes from the pressure of the air, which feels a flight of stairs */
  air: boolean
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
  /** the places that came first after a break */
  after: number[]
}

// A clock that can stand still: what is counted so far, and since when it runs again.
export interface ActivityClock {
  seconds: number
  /** null while it stands */
  goingSince: string | null
}
