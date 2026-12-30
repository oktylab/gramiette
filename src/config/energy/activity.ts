// What moving costs, in one line each: unit, then source.
export const ACTIVITY_ENERGY = {
  /**
   * J for each kg and metre by slope (1 = 45 degrees), from the fifth power down, above standing; minetti2002. Between -0.45
   * and 0.45. Against the figures in its abstract these are 3 to 6 % high at the ends
   */
  running: [155.4, -30.4, -43.3, 46.3, 19.5, 3.6],
  /** the same for walking; minetti2002, whose slowest walkers used 1.64 on the level, less than the 2.5 here */
  walking: [280.5, -58.7, -76.8, 51.9, 19.6, 2.5],
  joulePerKcal: 4184,
  /** share of the energy that reaches the pedals; sidossis1992 measured 0.21 to 0.24 */
  pedalling: 0.22,
  /** kg of the bicycle that goes up too; ours */
  bicycleKg: 12,
}

// When what was recorded takes the place of the training days a person says; all ours. Four weeks hold a normal week and an
// odd one, and somebody who records in only one or two of them does not record what they do.
export const RECORDED = {
  days: 28,
  weeksOf4: 3,
  /** kcal a day */
  step: 10,
  /** what an activity adds to a day in the end: the body saves about 28 % of it elsewhere (Careau 2021) */
  kept: 0.72,
}

// What riding takes as a multiple of rest, by speed in km/h; herrmann2024. Between two of them it lies between.
export const RIDING_MET: [kmh: number, met: number][] = [
  [15, 4],
  [17.7, 6.8],
  [20.8, 8],
  [24, 10],
  [28.2, 12],
  [33, 16.8],
]
