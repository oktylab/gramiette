// What moving takes, in one line each: unit, then source.
export const ACTIVITY_ENERGY = {
  /**
   * W for each kg on foot, by the speed in m/s: `still`, and what each power of the speed adds; looney2019level, from 48
   * studies of standing and walking
   */
  walking: {
    still: 1.44,
    bySpeed: [
      [1.94, 0.43],
      [0.24, 4],
    ],
  },
  /** the same for running; looney2023 */
  running: {
    still: 4.43,
    bySpeed: [
      [1.51, 1],
      [0.37, 2],
    ],
  },
  /**
   * W for each kg, m/s and slope (1 = 45 degrees), and three figures for how a way down gives some of it back and a steep one
   * takes it again; looney2019slope from -0.40 to 0.45, and looney2026 from
   * -0.45 to 0.82, read as its preprint of 2025
   */
  walkingSlope: { factor: 34, back: 1.05, turn: 1.11, evenAt: 32 },
  runningSlope: { factor: 30.43, back: 1.133, turn: 1.056, evenAt: 43 },
  /** the steepest slope both were measured on */
  steepest: 0.45,
  /** kcal for each kg and hour at rest: one MET; herrmann2024 */
  rest: 1,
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
  /** seconds of a day faster than people walk, from which it is a day of training: a run for the bus is none */
  trains: 600,
  /** what an activity adds to a day in the end: the body saves about 28 % of it elsewhere (Careau 2021) */
  kept: 0.72,
}

// What riding on the level takes as a multiple of rest, by speed in km/h; herrmann2024. Between two of them it lies between.
// Slower than the first there is no figure: each metre then takes what it does at the first, which is ours.
export const RIDING_MET: [kmh: number, met: number][] = [
  [15, 4],
  [17.7, 6.8],
  [20.8, 8],
  [24, 10],
  [28.2, 12],
  [33, 16.8],
]
