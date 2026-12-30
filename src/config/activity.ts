export const ACTIVITY_LIMITS = {
  /** a week: a forgotten clock and no activity */
  seconds: 7 * 86_400,
  distanceM: 1_000_000,
  climbM: 20_000,
  /** a place a second for two days */
  places: 172_800,
  corrections: 1000,
}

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
  stillReach: 3,
  /** seconds at a start in which the places may still be finding themselves: those much worse than the best are left out */
  settles: 20,
  settledWithin: 1.5,
  /** seconds a step may take; the rest of a longer one is standing still */
  standsAfter: 15,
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

// What the card shows while somebody goes. All ours.
export const LIVE = {
  /** seconds the speed of now is read over, as the satellites feel it */
  speedOver: 5,
  /** places on each side, where the phone does not say how fast it is */
  placesOver: 6,
  /** seconds that tell what somebody does now: a rider who waits at a light still rides */
  kindOver: 180,
  /** seconds without a place, which comes every second, until the signal is gone */
  lostAfter: 10,
  /** the strip of the last minutes: seconds of one bar, and how many there are */
  barSeconds: 5,
  bars: 40,
  /** km/h: a slower bar stands still, and one of the fast walker fills the strip */
  barStill: 1,
  barFull: 6,
}

// How the way is told in parts: where somebody stood, where the phone was not sure, and where it said nothing. All ours.
export const PARTS = {
  /** seconds somebody stands until it is a stop: a kerb or a door is none */
  stopFrom: 30,
  /** places in a row that are not believed until it is a part of its own */
  vagueFrom: 3,
  /** metres and seconds of a step between two stops that is still the wandering of one */
  sameStop: { metres: 20, seconds: 30 },
}

// A part that the phone never recorded, as it is added: how long it is at first, and by how many places it can be shaped. Ours.
export const ADDED = { seconds: 300, places: 30 }

// km/h: a faster step is a jump of the signal, or somebody was driven. `slow` is for who never got faster than people walk:
// the wandering of the signal is as large for them, and easier to see.
export const FASTEST_KMH = { slow: 15, foot: 40, bike: 110 }

// How the app tells what somebody does, from how fast they go. The speeds are km/h.
export const BY_SPEED = {
  /** seconds on the move that are read together: long enough for the signal, short enough for a red light */
  over: 60,
  /** where people no longer walk by themselves, about 2 m/s; rotstein2005 */
  walksBelow: 7.2,
  /** ours: how many of the minutes are quicker than those that tell how fast somebody gets: one alone may be a jump */
  quickest: 0.1,
  /** ours: between runners, 10 with a spread of 1.3, and riders in a town, 17 with a spread of 3.2 */
  ridesFrom: 13,
  /** ours: nobody on foot is this fast in their quickest minutes, but a rider is who took most of them to get up a hill */
  outruns: 22,
  /** ours: nobody keeps this up by themselves for a minute on the level, so they are driven */
  drivenFrom: 45,
}

// Metres of a way that are read together for their speed and their slope: over one step the noise of both is larger than they
// are. Ours.
export const STRETCH_M = 100
