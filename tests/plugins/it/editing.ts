import type { Correction, Fixes } from '@/shared/schemas/activity/activityTrack'
import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { it as base } from 'vitest'
import { partBordersOf, ownTimeOf, tilesOf } from '@/frontend/features/activity/utils/edit/activityTiles'
import { activityParts } from '@/frontend/utils/activity/activityParts'
import { activityEngine } from '@/shared/calculations/activity/engine/activityEngine'
import { momentsOf } from '@/shared/calculations/activity/engine/moments'
import { fixesOf } from '../builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('readWay', () => (fixes: Fixes, corrections: Correction[] = []): MapShownWay => {
    const read = activityEngine(fixes, corrections)
    if (!read.track) throw new Error('nothing is left')
    return { track: read.track, at: read.at, parts: activityParts(fixes, read, corrections) }
  })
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
  .extend('tiles', ({ gone }) => (corrections: Correction[] = [], borders?: number[]): ActivityTile[] => {
    const parts = activityParts(gone, activityEngine(gone, corrections), corrections)
    return tilesOf(parts, borders ?? partBordersOf(parts, ownTimeOf(gone)), momentsOf(gone, corrections))
  })
