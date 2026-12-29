import { MAP_LAYER_IDS } from '@/config/offlineMap'
import { type Area, packsOf } from './area'
import type { AreaProgress } from './AreaLoad'
import type { Offline } from './OfflineMaps'

export type AreaState = 'missing' | 'going' | 'waiting' | 'stopped' | 'here'

export interface AreaNow {
  state: AreaState
  /** null as long as nothing of it was ever loaded */
  progress: AreaProgress | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function areaNow({ maps, going, waiting }: Offline, area: Area): AreaNow {
  const map = maps.find(({ id }) => id === area.id)
  if (!map) return { state: 'missing', progress: null }
  if (going?.id === area.id) return { state: 'going', progress: going.progress }
  const progress = soFar(area, new Set(Object.keys(map.packs)))
  if (map.isWhole) return { state: 'here', progress }
  return { state: waiting.includes(area.id) ? 'waiting' : 'stopped', progress }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function soFar(area: Area, known: Set<string>): AreaProgress {
  const plans = packsOf(area)
  const [streets, houses, hills] = MAP_LAYER_IDS.map((layer) => {
    const mine = plans.filter((plan) => plan.layer === layer)
    const tilesIn = (some: typeof mine): number => some.reduce((sum, { tiles }) => sum + tiles.length, 0)
    return { share: tilesIn(mine.filter(({ key }) => known.has(key))) / tilesIn(mine), bytes: 0 }
  })
  const none = { share: 0, bytes: 0 }
  return { streets: streets ?? none, houses: houses ?? none, hills: hills ?? none }
}
