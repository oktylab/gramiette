////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MARK_DIAL = {
  stepS: 1 / 480,
  longestFrameS: 0.034,
  sides: [-3, -2, -1, 0, 1, 2, 3],
  rolled: [-4, -3, -2, -1, 0, 1, 2, 3, 4],
  strengths: [1, 0.85, 0.68, 0.52, 0, 0],
  topPx: 250,
  lowPx: 200,
  middle: { x: 128, y: 126 },
  pivot: { x: 128, y: 300 },
  aroundPx: 256,
  mostLines: 9,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MARK_MOVES = {
  whip: { seconds: 1.9, pullS: 0.22, coilS: 0.32, burstS: 0.7 },
  swing: { seconds: 3.1 },
  wheel: { seconds: 2.2, farLines: 5, backS: 0.28 },
  pour: { seconds: 2.3, lines: 2, eachS: 1.15 },
  weight: { seconds: 1.7, hold: 170, needleHold: 51 },
  wave: { seconds: 1.5, farLines: 5.5, runsS: 0.85 },
  fan: {
    seconds: 2.3,
    asideDegrees: 27,
    sweepsS: 0.62,
    opensS: 1.12,
    laterS: { closes: 0.035, sweeps: 0.03, opens: 0.045 },
  },
  somersault: { seconds: 1.9, leapsS: 0.3, airS: 0.52, flatS: 0.09, highPx: 125 },
  drip: { seconds: 1.9, letsGoS: 0.78, hangsPx: 188, fallsPx: 234, gonePx: 330 },
  orbit: { seconds: 2.6, outPx: 82, inPx: 48, leanPx: 9, leaveS: 0.05, homeS: 1.35, turnsS: 1.65 },
  knock: { seconds: 2.7, liftedS: 0.45, fallsS: 0.32, swingS: 0.64, howFar: [1, 0.9, 0.38], degrees: 34 },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type MarkMoveName = keyof typeof MARK_MOVES
