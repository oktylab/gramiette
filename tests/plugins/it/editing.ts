import { it as base } from 'vitest'
import type { Correction, Fixes } from '@/domain/activity'
import { bordersOf, type Tile, tilesOf } from '@/features/activity/edit/tiles/tilesOf'
import { ownOf } from '@/features/activity/edit/tiles/addedOn'
import { momentsOf } from '@/rules/activity/momentsOf'
import { partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'
import { fixesOf } from '../builders/fixes'

/**
 * `gone`: a walk to the north of 300 seconds, 300 of standing, 300 more with the clock stopped for 100 seconds after 750,
 * and 100 where the phone was not sure; `all`: its first and its last place; `tiles(corrections, borders)`: how it is shown
 */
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
