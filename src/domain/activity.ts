export const ACTIVITY_KINDS = ['foot', 'bike'] as const

export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

export const OLDER_KINDS: Record<string, ActivityKind> = { walk: 'foot', run: 'foot', cycle: 'bike' }

export type Stretch = [metres: number, seconds: number, rise: number]

export interface Track {
  v: 1
  t: number[]
  lat: number[]
  lon: number[]
  h: (number | null)[]
  after: number[]
  air: boolean
  moved?: number[] | undefined
}

export interface StreetLine {
  kind: string
  lat: number[]
  lon: number[]
}

export interface Fixes {
  t: number[]
  lat: number[]
  lon: number[]
  h: (number | null)[]
  acc: number[]
  air: (number | null)[]
  speed: (number | null)[]
  heading?: (number | null)[] | undefined
  ground?: (number | null)[] | undefined
  after: number[]
  line?: 'air' | 'satellites' | undefined
  streets?: StreetLine[] | undefined
  room?: number | undefined
}

export const STRETCH_IS = ['gone', 'stop', 'straight', 'break'] as const

export type StretchIs = (typeof STRETCH_IS)[number]

interface Over {
  from: number
  to: number
}

export interface Told extends Over {
  is: StretchIs | 'recorded'
  put?: { at: number; lat: number; lon: number } | undefined
  sure?: true | undefined
}

export interface Timed extends Over {
  is: 'took'
  seconds: number
  moves: 'before' | 'after'
  sure?: true | undefined
}

export type Correction = Told | Timed

export interface ActivityClock {
  seconds: number
  goingSince: string | null
}
