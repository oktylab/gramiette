import { reducedMotion } from '@/page/app/look/LessMotion'
import type { Ready } from './HouseStock'

// The seconds until everything of a tile has settled.
export const SETTLED_S = 1.4

// In seconds since the tile was there.
export const ageOf = ({ since }: Ready): number =>
  reducedMotion() ? SETTLED_S : (performance.now() - (since ?? 0)) / 1000
