import type { RouteKind } from '@/domain/activity'

export const ACTIVITY_LIMITS = {
  /** a week: a forgotten clock and no activity */
  seconds: 7 * 86_400,
  distanceM: 1_000_000,
  climbM: 20_000,
  nameLength: 80,
  exercises: 40,
  /** of one exercise, of push-ups, of rounds */
  sets: 200,
  kg: 1000,
  times: 1000,
  poolM: { least: 5, most: 100 },
  lengths: 4000,
  kmh: 40,
  slope: 40,
  legs: 2000,
  /** a place a second for two days */
  places: 172_800,
}

// Of an activity that is entered afterwards, while none of its kind was done before.
export const FIRST_MINUTES = 30

// What a kind starts with that was never done before.
export const FIRST_VALUES = {
  poolM: 25,
  mill: { kmh: 5, slope: 0 },
  set: { kg: 20, times: 8 },
  reps: 10,
  exercises: ['squat', 'benchPress', 'barbellRow'],
} as const

// How a route is read from the places of the phone. All ours. The first three were chosen with a made-up walk, run and ride
// through a town with a corner every 120 m, with places off by 3 to 8 m: read as they come, a walk came out 8 to 44 % too
// long, and with these the length is right within about 3 %.
export const TRACK = {
  /** metres; a place that may be further off than this says nothing */
  worstAccuracy: 30,
  /** metres of the way over which places are evened out */
  evenOver: 3,
  /** metres of a step that is believed: the place of a phone that lies still wanders by a few */
  leastStep: 8,
  /** a step is also longer than this many times how far off its places may be: indoors the wandering is larger */
  stepPerDoubt: 0.8,
  /** m/s that the satellites feel; somebody slower stands, and only a place this many times its doubt away moves them */
  stillBelow: 0.4,
  stillReach: 2,
  /** seconds at a start in which the places may still be finding themselves: those much worse than the best are left out */
  settles: 20,
  settledWithin: 1.5,
  /** seconds a step may take; the rest of a longer one is standing still */
  standsAfter: 15,
  /** seconds without a place until the way between is not known */
  lostAfter: 30,
  /** places in a row that seem impossible, but not from one another, until the ones before them were the wrong ones */
  believedAfter: 5,
  /** metres of height that count as a climb: less is the noise of the air */
  climbBand: 2,
  /** the same for a height from satellites, which is several times less sure */
  climbBandSatellite: 6,
  /** metres to each side over which the height is evened out */
  heightOver: 25,
  /** the same for a height from satellites */
  heightOverSatellite: 50,
  /** points of the small drawing */
  outlinePoints: 28,
}

// km/h: a faster step is a jump of the signal.
export const FASTEST_KMH: Record<RouteKind, number> = { walk: 15, hike: 20, run: 40, row: 30, skate: 70, cycle: 110 }

// The metres of a route are kept by slope, in steps of so many percent up to the steepest that was measured in a laboratory.
export const SLOPES = { step: 5, most: 45 }
