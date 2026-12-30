export const HEIGHT = {
  metres: 5,
  seconds: 5,
  steepLeast: 0.02,
  steepMost: 0.25,
  steep: 0.09,
  steepFor: 75,
  read: { short: 25, long: 150 },
  perSecond: 0.03,
  perMetre: 0.015,
  overBreak: 50,
  odd: 4,
  believedAfter: { air: 1, satellites: 6, map: Infinity },
}

export const BY_AIR = { shakes: 0.7, drifts: 0.04 }

export const BY_SATELLITES = {
  shakes: 1.5,
  perMetreOff: 0.1,
  wandersLeast: 1.5,
  wandersMost: 12,
  wanders: 4,
  wandersFor: 200,
  level: 20,
}

export const BY_MAP = {
  shakes: 0.4,
  offFor: 50,
  over: 70,
  offLeast: 0.4,
  offMost: 20,
  offAlone: 1.2,
}
