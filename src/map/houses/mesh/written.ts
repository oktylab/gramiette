import type { Site } from '@/page/atlas/along/groundHeights'

const MOST = 32_767

export const FACING = 127

export const WRITTEN = {
  numbers: 8,
  place: 1.2 / 65_534,
  height: 0.03,
}

export interface MeshSite extends Site {
  base: number
}

export const within = (steps: number): number => Math.round(Math.min(MOST, Math.max(-MOST, steps)))

export const pair = (low: number, high: number): number =>
  (((Math.round(high) & 255) << 24) >> 16) | (Math.round(low) & 255)
