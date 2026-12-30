export const ACTIVITY_LIMITS = {
  seconds: 7 * 86_400,
  distanceM: 1_000_000,
  climbM: 20_000,
  places: 172_800,
  corrections: 1000,
}

export const TRACK = {
  worstAccuracy: 30,
  leastStep: 3,
  settles: 20,
  settledWithin: 1.5,
  settled: 8,
  standsAfter: 6,
  believedAfter: 5,
  climbBand: 2,
  outlinePoints: 28,
}

export const LIVE = {
  speedOver: 5,
  placesOver: 6,
  kindOver: 180,
  lostAfter: 10,
  barSeconds: 5,
  bars: 40,
  barStill: 1,
  barFull: 6,
}

export const PARTS = {
  stopFrom: 30,
  vagueFrom: 3,
  movesFrom: 0.4,
  sameStop: { metres: 20, seconds: 30 },
}

export const ADDED = { seconds: 300, places: 30 }

export const FASTEST_KMH = { slow: 15, foot: 40, bike: 110 }

export const BY_SPEED = {
  over: 60,
  walksBelow: 7.2,
  quickest: 0.1,
  ridesFrom: 13,
  outruns: 22,
  drivenFrom: 45,
}

export const STRETCH_M = 100
