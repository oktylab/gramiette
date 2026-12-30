// How high somebody was, from three that are each wrong in their own way: the pressure of the air drifts with the weather,
// satellites wander for minutes, and a map is as good as its survey: some have the roofs of a city in them.
// The numbers were chosen on walks with a known height (Nantes, Hong Kong), and judged on others.
export const HEIGHT = {
  /** metres and seconds that are read as one: the middle of what was said in them, so that one odd number says nothing */
  metres: 5,
  seconds: 5,
  /** how steep a way is, as a share: between these, and so much when it cannot be told; and the metres over which that
   *  changes */
  steepLeast: 0.02,
  steepMost: 0.25,
  steep: 0.09,
  steepFor: 75,
  /** the two lengths in metres over which a way is read for that */
  read: { short: 25, long: 150 },
  /** metres that somebody rises besides: with the root of a second, as in a lift, and of a metre, as on stairs */
  perSecond: 0.03,
  perMetre: 0.015,
  /** metres that somebody may be higher or lower after a break */
  overBreak: 50,
  /** deviations a number may be off until it is doubted, and how many doubted ones in a row are believed after all */
  odd: 4,
  believedAfter: { air: 1, satellites: 6, map: Infinity },
}

// Metres by which the pressure of the air shakes, and drifts with the root of a second.
export const BY_AIR = { shakes: 0.7, drifts: 0.04 }

// Metres by which a height from satellites shakes, more the less sure its place is; how far it wanders, between these, and for
// how many seconds; and by how much all of it may be off.
export const BY_SATELLITES = {
  shakes: 1.5,
  perMetreOff: 0.1,
  wandersLeast: 1.5,
  wandersMost: 12,
  wanders: 4,
  wandersFor: 200,
  level: 20,
}

// Metres by which a map shakes, and over how many metres of the way it is wrong in the same direction.
export const BY_MAP = {
  shakes: 0.4,
  offFor: 50,
  /** metres of the way over which its rises are held against those of the others */
  over: 70,
  /** the least and the most that it is taken to be off, and how much with nothing to hold it against */
  offLeast: 0.4,
  offMost: 20,
  offAlone: 1.2,
}
