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
  /** steps that the person said were gone all the time, however slow they look */
  moved?: number[] | undefined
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
  /** only the line of it was kept, as versions up to 1.1 did, and this is where its heights are from */
  line?: 'air' | 'satellites' | undefined
}

// What the person can say a stretch of the way was: gone as the phone says, one place, a straight line between its ends, or
// nothing of the way at all.
export const STRETCH_IS = ['gone', 'stop', 'straight', 'break'] as const
export type StretchIs = (typeof STRETCH_IS)[number]

// The person knows better. The places stay as the phone gave them; this lies over them, and a later one over an earlier.
export interface Correction {
  /** places of the phone, both included */
  from: number
  to: number
  /** `recorded`: as the app read it, whatever was said before */
  is: StretchIs | 'recorded'
  /** on a straight line: the one place it goes through, which the person put there */
  put?: { at: number; lat: number; lon: number } | undefined
}

// A clock that can stand still: what is counted so far, and since when it runs again.
export interface ActivityClock {
  seconds: number
  /** null while it stands */
  goingSince: string | null
}
