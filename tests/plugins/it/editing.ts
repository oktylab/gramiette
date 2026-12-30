import { it as base } from 'vitest'
import type { Correction, Fixes } from '@/domain/activity'
import { bordersOf, ownOf, type Tile, tilesOf } from '@/features/activity/tiles/tiles'
import { partsOf } from '@/rules/activity/parts/partsOf'
import { momentsOf, wayOf } from '@/rules/activity/way/wayOf'
import { fixesOf } from '../builders/fixes'

export const it = base
  .extend('gone', (): Fixes => {
    const metres = (t: number): number => 1.4 * (t < 300 ? t : t < 600 ? 300 : t - 300)
    const fixes = fixesOf(1000, (t) => ({
      north: metres(t),
      acc: t >= 900 ? 50 : 5,
      speed: t >= 300 && t < 600 ? 0 : 1.4,
    }))
    return { ...fixes, t: fixes.t.map((t) => (t < 750 ? t : t + 100)), after: [750] }
  })
  .extend('all', { from: 0, to: 999 })
  .extend('tiles', ({ gone }) => (corrections: Correction[] = [], borders?: number[]): Tile[] => {
    const parts = partsOf(gone, wayOf(gone, corrections), corrections)
    return tilesOf(parts, borders ?? bordersOf(parts, ownOf(gone)), momentsOf(gone, corrections))
  })
