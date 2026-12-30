import type { Point } from './outline'

export interface Roof {
  high: number
  east: number
  south: number
}

export const roofAt = ({ high, east, south }: Roof, middle: Point, x: number, y: number): number =>
  high + east * (x - middle.x) + south * (y - middle.y)
