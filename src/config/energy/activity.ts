import type { ActivityKind } from '@/domain/activity'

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
  /** km/h, from where somebody on a treadmill runs; ours */
  runsFrom: 7,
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

// Energy as a multiple of rest, by speed in km/h; herrmann2024. Between two of them it lies between.
export const MET_BY_SPEED: Partial<Record<ActivityKind, [kmh: number, met: number][]>> = {
  cycle: [
    [15, 4],
    [17.7, 6.8],
    [20.8, 8],
    [24, 10],
    [28.2, 12],
    [33, 16.8],
  ],
  skate: [
    [10, 5],
    [14.4, 7.5],
    [17.7, 9.8],
    [21.3, 12.3],
    [24, 15.5],
  ],
  row: [
    [4.7, 2.8],
    [8, 5.8],
    [10, 12.5],
  ],
  // slow and fast without a speed in the source; the two speeds are ours
  swim: [
    [2.4, 5.8],
    [4.1, 9.8],
  ],
}

// The same without a speed; herrmann2024, but for `other`, which is ours.
export const MET: Record<ActivityKind, number> = {
  walk: 3.8,
  hike: 5.3,
  run: 9.3,
  cycle: 7,
  skate: 7,
  row: 3.5,
  treadmill: 3.8,
  gym: 3.5,
  pushups: 3.8,
  pullups: 3.8,
  rope: 11.8,
  trampoline: 6.3,
  swim: 5.8,
  other: 4,
}
