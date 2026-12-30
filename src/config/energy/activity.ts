export const ACTIVITY_ENERGY = {
  walking: {
    still: 1.44,
    bySpeed: [
      [1.94, 0.43],
      [0.24, 4],
    ],
  },
  running: {
    still: 4.43,
    bySpeed: [
      [1.51, 1],
      [0.37, 2],
    ],
  },
  walkingSlope: { factor: 34, back: 1.05, turn: 1.11, evenAt: 32 },
  runningSlope: { factor: 30.43, back: 1.133, turn: 1.056, evenAt: 43 },
  steepest: 0.45,
  rest: 1,
  joulePerKcal: 4184,
  pedalling: 0.22,
  bicycleKg: 12,
}

export const RECORDED = {
  days: 28,
  weeksOf4: 3,
  step: 10,
  trains: 600,
  kept: 0.72,
}

export const RIDING_MET: [kmh: number, met: number][] = [
  [15, 4],
  [17.7, 6.8],
  [20.8, 8],
  [24, 10],
  [28.2, 12],
  [33, 16.8],
]
