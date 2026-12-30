import { FINE_GROUPS, FINE_KEYS, type FineGroup, type FineKey, MAP_FINE, type MapFine } from '@/config/mapFine'
import type { MapChoices } from '@/page/map/choices'

// What can be seen on the map as it is now: nothing of the houses while there are none.
export function keysIn(group: FineGroup, { is3d, hasNames, hasHouses }: MapChoices): FineKey[] {
  const isThere = { '3d': is3d, names: hasNames, solid: is3d && hasHouses }
  return FINE_KEYS.filter((key) => {
    const one = MAP_FINE[key]
    return one.group === group && (!('needs' in one) || isThere[one.needs])
  })
}

export const groupsIn = (choices: MapChoices): FineGroup[] =>
  FINE_GROUPS.filter((group) => keysIn(group, choices).length > 0)

export const isAnyTuned = (fine: MapFine): boolean => FINE_KEYS.some((key) => fine[key] !== MAP_FINE[key].first)
