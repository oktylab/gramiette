import type { XY } from './Plane'

export const apart = (one: XY, other: XY): number => Math.hypot(one[0] - other[0], one[1] - other[1])

export const dot = (one: XY, other: XY): number => one[0] * other[0] + one[1] * other[1]
