export const SMOOTH = {
  turn: 0.17,
  turnPerSpeed: 0.05,
  shake: 2.5,
  drift: 0.6,
  driftLeast: 1.2,
  driftMost: 9,
  driftFor: 60,
  odd: 3,
  lostAfter: 10,
  lostSpeed: 1.5,
}

export const ON_STREET = {
  every: 8,
  reach: 10,
  reachPerDrift: 2.6,
  reachMost: 32,
  free: 1.1,
  leave: 2,
  enter: 2.5,
  detour: 4,
  map: 2.5,
  mapPath: 1,
  side: 0.8,
  sidePath: 0.5,
  sideFor: 150,
}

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

export const STANDING = {
  feltSpread: 0.25,
  feltMost: 2,
  placesSpread: 0.15,
  placesSpreadAlone: 0.35,
  placesMost: 4,
  over: 10,
  walks: 1.1,
  walksSpread: 0.6,
  change: 6,
}

export const DRAWN = {
  hold: 15,
  back: 120,
  blend: 0.93,
}
