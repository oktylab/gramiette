import type { Fixed } from '@/shared/core/fixed'
import type { UiEmoji } from '@/frontend/config/ui/uiEmojis'
import type { UiPoint } from '@/frontend/schemas/uiShapes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupTraySwing {
  by: number
  beat: number
  rest: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface SetupTraySway {
  by: number
  turns?: number
  between: readonly [from: number, full: number, until: number, over: number]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface SetupTrayThing extends UiPoint {
  name: UiEmoji
  size: number
  foot: UiPoint
  weight: number
  slip: number
  drag: number
  lean: SetupTraySwing
  bend: SetupTraySwing
  soft: number
  slab: number
  filmMs: number
  loads: readonly SetupTraySway[]
  pulls: readonly SetupTraySway[]
  lifts: readonly number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY = {
  wide: 360,
  high: 316,
  middle: { x: 180, y: 132 },
  radius: 152,
  flat: 0.52,
  up: 0.85,
  deep: 0.1,
  picture: 96,
  shade: { size: 64, share: 0.96, flat: 0.38, slabFlat: 0.56, up: 5 },
  turned: 0.8,
  logoFrom: 228,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const STIFF: Fixed<SetupTraySwing> = { by: 0, beat: 9, rest: 0.7 }

const ROLLS = [0, -0.016, -0.016, -0.031, -0.031, -0.047, -0.047, -0.016, 0.078, 0.078, 0.125, 0.094, 0.031] as const

const ROLL_ENDS = [-0.016, -0.016, -0.016] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY_THINGS: Fixed<SetupTrayThing[]> = [
  {
    name: 'cherry',
    x: -76,
    y: -60,
    size: 74,
    foot: { x: 0.48, y: 0.98 },
    weight: 0.4,
    slip: 0.85,
    drag: 5,
    lean: { by: 0.3, beat: 8, rest: 0.5 },
    bend: { by: 1.35, beat: 5.4, rest: 0.17 },
    soft: 0.04,
    slab: 0,
    filmMs: 3126,
    loads: [],
    pulls: [{ by: 0.4, turns: 2, between: [0.1, 0.3, 0.6, 0.85] }],
    lifts: [
      0, -0.004, -0.012, -0.016, -0.02, -0.024, -0.016, 0.004, 0.035, 0.066, 0.07, 0.074, 0.105, 0.133, 0.141, 0.137,
      0.133, 0.137, 0.148, 0.148, 0.117, 0.058, 0.011, 0.008, 0.008, -0.004, -0.008, -0.012, -0.012, -0.004, 0, 0,
    ],
  },
  {
    name: 'yoghurt',
    x: 4,
    y: -104,
    size: 80,
    foot: { x: 0.49, y: 0.98 },
    weight: 0.9,
    slip: 0.5,
    drag: 6.5,
    lean: { by: 0.6, beat: 8.5, rest: 0.36 },
    bend: STIFF,
    soft: 0.05,
    slab: 0,
    filmMs: 4200,
    loads: [{ by: -0.35, between: [0.3, 0.4, 0.44, 0.54] }],
    pulls: [],
    lifts: [],
  },
  {
    name: 'energy',
    x: 78,
    y: -66,
    size: 78,
    foot: { x: 0.49, y: 0.97 },
    weight: 0.9,
    slip: 0.55,
    drag: 7,
    lean: { by: 0.55, beat: 13, rest: 0.34 },
    bend: STIFF,
    soft: 0,
    slab: 0,
    filmMs: 2501,
    loads: [],
    pulls: [
      { by: 0.9, between: [0.16, 0.24, 0.28, 0.36] },
      { by: -0.9, between: [0.38, 0.46, 0.52, 0.62] },
    ],
    lifts: [],
  },
  {
    name: 'waffle',
    x: -106,
    y: 26,
    size: 76,
    foot: { x: 0.5, y: 0.89 },
    weight: 0.8,
    slip: 0.3,
    drag: 9,
    lean: { by: 0.1, beat: 11, rest: 0.9 },
    bend: STIFF,
    soft: 0.05,
    slab: 9,
    filmMs: 3541,
    loads: [{ by: -0.5, between: [0.3, 0.55, 0.6, 0.68] }],
    pulls: [],
    lifts: [],
  },
  {
    name: 'blueberry',
    x: -2,
    y: 0,
    size: 58,
    foot: { x: 0.3, y: 0.96 },
    weight: 0.4,
    slip: 1.5,
    drag: 3.4,
    lean: { by: 0.3, beat: 7, rest: 0.5 },
    bend: STIFF,
    soft: 0.06,
    slab: 0,
    filmMs: 3167,
    loads: [],
    pulls: [{ by: 0.35, turns: 2, between: [0, 0.2, 0.8, 1] }],
    lifts: [],
  },
  {
    name: 'melon',
    x: 104,
    y: 22,
    size: 72,
    foot: { x: 0.54, y: 0.9 },
    weight: 1.2,
    slip: 0.6,
    drag: 6,
    lean: { by: 1.5, beat: 4.6, rest: 0.2 },
    bend: STIFF,
    soft: 0.02,
    slab: 0,
    filmMs: 3600,
    loads: [],
    pulls: [{ by: 0.7, turns: 1, between: [0, 0.12, 0.88, 1] }],
    lifts: [...ROLLS, ...ROLL_ENDS, ...ROLLS, ...ROLL_ENDS],
  },
  {
    name: 'corn',
    x: -46,
    y: 104,
    size: 72,
    foot: { x: 0.24, y: 0.97 },
    weight: 0.7,
    slip: 0.9,
    drag: 4.6,
    lean: { by: 0.45, beat: 7.4, rest: 0.45 },
    bend: { by: 0.3, beat: 6.8, rest: 0.3 },
    soft: 0.04,
    slab: 0,
    filmMs: 2850,
    loads: [],
    pulls: [],
    lifts: [],
  },
  {
    name: 'soup',
    x: 54,
    y: 104,
    size: 74,
    foot: { x: 0.49, y: 0.91 },
    weight: 2,
    slip: 0.22,
    drag: 9,
    lean: { by: 0.12, beat: 14, rest: 0.5 },
    bend: STIFF,
    soft: 0,
    slab: 0,
    filmMs: 3120,
    loads: [{ by: 1.2, between: [0.5, 0.53, 0.54, 0.7] }],
    pulls: [],
    lifts: [],
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY_FEEL = {
  stepSeconds: 1 / 120,
  mostFrameSeconds: 0.05,
  phone: { half: 19, x: 0.165, y: 0.14, wakes: 0.8 },
  load: { x: 5.2e-4, y: 4.4e-4, pull: 26 },
  tray: { stiffness: 44, damping: 9.4, most: { x: 0.23, y: 0.18 }, first: 0.87 },
  finger: { tips: 0.1, sinks: 2.5, tapMs: 400, tapPx: 9, beside: 24 },
  sink: { stiffness: 120, damping: 15 },
  hand: { stiffness: 46, damping: 8.2, leans: 140, most: 30, shown: 34, takes: 0.42 },
  logo: { by: 1.5, fades: 7 },
  slide: { home: 11, down: 1150, room: 138, wide: 0.24, touching: 0.36, apart: 22 },
  sway: { most: 900, lean: 1.6e-4, bend: 2.6e-4, leansBy: 1.1, bendsBy: 1.2, knock: 0.004, knockFrom: 24 },
  tall: { stiffness: 150, damping: 13, wide: 0.7 },
  mostLean: 0.3,
  mostBend: 0.34,
  hit: { up: 0.42, wide: 0.62, half: 0.4, least: 0.3, lean: 1.1, bend: 1.5, rolls: 46 },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY_FILMS = {
  firstAfter: 0.8,
  twoAfter: 0.7,
  threeAfter: 2.2,
  most: 3,
  nextInRow: 0.7,
  waits: 2.5,
  until: 75,
  settles: 8,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY_LOGO = {
  size: 256,
  pivot: { x: 128, y: 191 },
  ticks: [24.8, 17.2, 9.6],
  follows: 0.54,
  gone: 3.6,
  seen: 7.2,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TILT = {
  first: 8,
  gapSeconds: 1.5,
  stepSeconds: { least: 0.004, most: 0.1 },
  speed: { share: 0.05, follows: 8 },
  smooth: { slow: 0.9, perSpeed: 0.16 },
  still: { within: 2, seconds: 1.2 },
  level: { near: 18, reached: 2, driftSeconds: 45, againSeconds: 1.1 },
  upright: { least: 0.6, front: -0.1, behind: -0.5 },
  otherAfterMs: 1500,
} as const
