// How an activity is recorded. Each way has a picture, numbers and a main button of its own.
export const ACTIVITY_WAYS = ['route', 'gym', 'reps', 'rounds', 'pool', 'mill'] as const
export type ActivityWay = (typeof ACTIVITY_WAYS)[number]

export const ACTIVITY_KINDS = [
  'walk',
  'run',
  'cycle',
  'hike',
  'skate',
  'row',
  'gym',
  'pushups',
  'pullups',
  'rope',
  'trampoline',
  'swim',
  'treadmill',
  'other',
] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

export const WAY_OF: Record<ActivityKind, ActivityWay> = {
  walk: 'route',
  run: 'route',
  cycle: 'route',
  hike: 'route',
  skate: 'route',
  row: 'route',
  gym: 'gym',
  pushups: 'reps',
  pullups: 'reps',
  rope: 'rounds',
  trampoline: 'rounds',
  other: 'rounds',
  swim: 'pool',
  treadmill: 'mill',
}

export const ROUTE_KINDS = ['walk', 'run', 'cycle', 'hike', 'skate', 'row'] as const satisfies ActivityKind[]
export type RouteKind = (typeof ROUTE_KINDS)[number]

export const isRoute = (kind: ActivityKind): kind is RouteKind => WAY_OF[kind] === 'route'

// What stands in the diary is the id, so an exercise can get a better name later. `own` has the name the person gave it.
export const EXERCISES = [
  'benchPress',
  'inclinePress',
  'dumbbellPress',
  'chestFly',
  'dips',
  'overheadPress',
  'lateralRaise',
  'pullUp',
  'pullDown',
  'barbellRow',
  'cableRow',
  'facePull',
  'bicepsCurl',
  'hammerCurl',
  'tricepsPress',
  'squat',
  'frontSquat',
  'legPress',
  'lunge',
  'legCurl',
  'legExtension',
  'deadlift',
  'romanianDeadlift',
  'hipThrust',
  'calfRaise',
  'crunch',
  'own',
] as const
export type ExerciseId = (typeof EXERCISES)[number]

export interface GymSet {
  /** 0 for the body alone */
  kg: number
  times: number
}

export interface GymExercise {
  id: ExerciseId
  /** of an `own` one */
  name?: string
  /** in the order they were done */
  sets: GymSet[]
}

// A speed and a slope of the treadmill, until the next one.
export interface MillLeg {
  /** seconds of the activity gone by when it was set */
  at: number
  kmh: number
  /** percent */
  slope: number
}

// What a list and the energy need of a route, so that neither reads its line.
export interface RouteDetail {
  way: 'route'
  v: 1
  /** the way as a drawing, x and y from 0 to 1, y down */
  outline: [number, number][]
  /** metres gone on each slope, from the steepest down to the steepest up (SLOPES in the numbers); none without places */
  bySlope: number[]
}

// What only one way of recording understands. `v` is raised when the shape changes, so that an older one can be told.
export type ActivityDetail =
  | RouteDetail
  | { way: 'gym'; v: 1; exercises: GymExercise[] }
  | { way: 'reps'; v: 1; sets: number[] }
  | { way: 'rounds'; v: 1; /** seconds each */ rounds: number[] }
  | { way: 'pool'; v: 1; poolM: number; lengths: number }
  | { way: 'mill'; v: 1; legs: MillLeg[] }

export type DetailOf<W extends ActivityWay> = Extract<ActivityDetail, { way: W }>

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

// Null for the one place of somebody who did not get far.
export const lineOf = (track: Track | null): Track | null => (track && track.t.length > 1 ? track : null)

// A clock that can stand still: what is counted so far, and since when it runs again.
export interface ActivityClock {
  seconds: number
  /** null while it stands */
  goingSince: string | null
}
