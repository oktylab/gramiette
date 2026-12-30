export const DT = 1 / 480

const STRONG = [1, 0.85, 0.68, 0.52, 0, 0]

const RAD = Math.PI / 180

const TOP = 250

const LOW = 200

export const MIDDLE = { x: 128, y: 126 }

const PIVOT = { x: 128, y: 300 }

export const SIDES = [-3, -2, -1, 0, 1, 2, 3] as const

export const clamp = (value: number, least: number, most: number): number => Math.min(most, Math.max(least, value))

export const mix = (from: number, to: number, share: number): number => from + (to - from) * share

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function eased(share: number): number {
  const x = clamp(share, 0, 1)
  return x * x * (3 - 2 * x)
}

export const bump = (at: number, from: number, long: number): number =>
  at > from && at < from + long ? Math.sin((Math.PI * (at - from)) / long) ** 2 : 0

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function turnAt(place: number): number {
  const far = Math.abs(place)
  return Math.sign(place) * (7.59 * far + 2.04 * Math.sin((Math.PI / 2) * Math.min(1, far)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function strongAt(place: number): number {
  const far = Math.min(4, Math.abs(place))
  const near = Math.floor(far)
  return mix(STRONG[near] ?? 0, STRONG[near + 1] ?? 0, far - near)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function needleAt(place: number, wide = 1): number {
  return Math.abs(place) < wide ? Math.cos((Math.PI / 2) * (place / wide)) ** 2 : 0
}

type Ends = [x1: number, y1: number, x2: number, y2: number]

export interface Line {
  ends: Ends
  top: number
  low: number
  alpha: number
}

interface Pose {
  turn: number
  long: number
  wide: number
  alpha: number
  lag?: number
  spin?: number
  up?: number
  jump?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineOf({ turn, long, wide, alpha, lag = 0, spin = 0, up = 0, jump = 0 }: Pose): Line {
  const top = Math.max(6, 9.5 + 8.5 * wide)
  const low = clamp(9.5 - 0.5 * wide, 5, 12)
  const [x1, y1] = turned(onDial(turn, TOP - top + up), spin)
  const [x2, y2] = turned(onDial(turn - lag, LOW - Math.max(-0.2, long) * 100 + low + up), spin)
  return { ends: [x1, y1 - jump, x2, y2 - jump], top, low, alpha: clamp(alpha, 0, 1) }
}

const onDial = (degrees: number, far: number): [number, number] => [
  PIVOT.x + Math.sin(degrees * RAD) * far,
  PIVOT.y - Math.cos(degrees * RAD) * far,
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function turned([x, y]: [number, number], degrees: number): [number, number] {
  const [cos, sin] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)]
  const [aside, down] = [x - MIDDLE.x, y - MIDDLE.y]
  return [MIDDLE.x + aside * cos - down * sin, MIDDLE.y + aside * sin + down * cos]
}
