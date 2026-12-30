import { FINE_KEYS, FINE_SUBJECTS, type FineGroup, type FineKey, type FineSubject, MAP_FINE } from '@/config/mapFine'
import type { MapFine } from '@/config/mapFine'
import type { MapChoices } from '@/page/map/choices'

interface Shown {
  group: FineGroup
  keys: FineKey[]
}

// What can be seen on the map as it is now: nothing of the houses while there are none.
export function groupsIn(subject: FineSubject, { is3d, hasNames, hasHouses }: MapChoices): Shown[] {
  const isThere = { '3d': is3d, names: hasNames, solid: is3d && hasHouses }
  const keysOf = (group: FineGroup): FineKey[] =>
    FINE_KEYS.filter((key) => {
      const one = MAP_FINE[key]
      return one.group === group && (!('needs' in one) || isThere[one.needs])
    })
  return FINE_SUBJECTS[subject].map((group) => ({ group, keys: keysOf(group) })).filter(({ keys }) => keys.length)
}

const isSubject = (key: string): key is FineSubject => key in FINE_SUBJECTS

export const subjectsIn = (choices: MapChoices): FineSubject[] =>
  Object.keys(FINE_SUBJECTS)
    .filter(isSubject)
    .filter((subject) => groupsIn(subject, choices).length > 0)

// The fog is not one of them: its amount stands beside its switch, with its own way back.
export const isAnyTuned = (fine: MapFine): boolean =>
  FINE_KEYS.some((key) => MAP_FINE[key].group !== 'fog' && fine[key] !== MAP_FINE[key].first)
