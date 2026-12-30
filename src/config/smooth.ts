// The line is worked out from all seconds together: where somebody is, how they move, and how far the signal has drifted.
// The numbers were chosen on walks whose true way was measured to a few centimetres (Nantes, Hong Kong) and on made-up ones.
export const SMOOTH = {
  /** m/s² with which somebody changes how they move, and what their speed adds, squared: a corner is taken at v²/r */
  turn: 0.17,
  turnPerSpeed: 0.05,
  /** metres by which a place shakes from one second to the next */
  shake: 2.5,
  /** the drift as a share of what the phone says it may be off, its limits in metres, and the seconds it lasts */
  drift: 0.6,
  driftLeast: 1.2,
  driftMost: 9,
  driftFor: 60,
  /** deviations a place may be off the line until it is believed less */
  odd: 3,
  /** seconds without a place until nothing is known of how somebody moved meanwhile */
  lostAfter: 10,
  /** m/s that somebody may have gone then */
  lostSpeed: 1.5,
}

// How the streets of the map pull at the line: as much as it is sure that somebody is on them.
export const ON_STREET = {
  /** metres of the way between two places that are held against the streets */
  every: 8,
  /** metres around one in which streets are looked for, more for one that drifts, and at most */
  reach: 10,
  reachPerDrift: 2.6,
  reachMost: 32,
  /** what it costs to be on no street, to leave one, and to come to one */
  free: 1.1,
  leave: 2,
  enter: 2.5,
  /** metres by which the way along the streets may differ from the one the phone tells */
  detour: 4,
  /** metres the map may be off, and off the middle of a path */
  map: 2.5,
  mapPath: 1,
  /** how far from the middle people walk, as a share of half the width, on a street and on a path */
  side: 0.8,
  sidePath: 0.5,
  /** seconds somebody keeps to a side */
  sideFor: 150,
}

// Half the width of a street in metres; a path is `other`.
export const HALF_WIDTH: Record<string, number> = {
  trunk: 8,
  primary: 7,
  secondary: 6,
  tertiary: 5,
  minor: 4,
  pedestrian: 5,
  service: 2.5,
  other: 1.5,
}

// Whether somebody stands. A satellite feels how fast the phone goes, much better than where it is.
export const STANDING = {
  /** m/s that are still felt while standing, and how much one second of it can say at most */
  feltSpread: 0.25,
  feltMost: 2,
  /** the same for how fast the places go on, over so many seconds */
  placesSpread: 0.15,
  /** and where the phone does not say how fast it goes */
  placesSpreadAlone: 0.35,
  placesMost: 4,
  over: 10,
  /** m/s of a walk: the middle and the spread */
  walks: 1.1,
  walksSpread: 0.6,
  /** how much it takes until somebody has stopped or gone on */
  change: 6,
}

// The line while somebody goes.
export const DRAWN = {
  /** seconds after which what is drawn stays as it is */
  hold: 15,
  /** seconds that are looked back at for the newest ones */
  back: 120,
  /** what is left after a second of the step between what is drawn and what is known better now */
  blend: 0.93,
}
