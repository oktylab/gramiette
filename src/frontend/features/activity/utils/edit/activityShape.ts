import { ACTIVITY_EDIT } from '@/frontend/features/activity/config/activityEdit'
import type { Correction, Fixes } from '@/shared/schemas/activity/activityTrack'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { MapBendable, MapShaped } from '@/frontend/schemas/map/mapView'
import { metresBetween, type LinePlace } from '@/shared/calculations/activity/line/line'
import { saidOf } from '@/shared/calculations/activity/way/said'
import { bentTo, straightOver } from './activitySaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Line = MapBendable['line']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Dots {
  made: number[]
  put: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bendableOf(
  way: ActivitySavedWay,
  tiles: ActivityTile[],
  tile: ActivityTile,
  kept: number[],
): MapBendable | null {
  if (tile.is === 'stop' || tile.is === 'out') return null
  const [before, after] = [tiles[tiles.indexOf(tile) - 1], tiles[tiles.indexOf(tile) + 1]]
  const line = drawnLineOf(way, tile)
  return {
    line: withMore(line),
    isStart: !before || before.is === 'out',
    isEnd: !after || after.is === 'out',
    isGuess: tile.is === 'guess' || metresOf(line) < ACTIVITY_EDIT.dotsApartM,
    kept,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawnLineOf({ parts }: ActivitySavedWay, { from, to }: ActivityTile): Line {
  const line: Line = []
  for (const { places, ids } of parts.filter((part) => part.from < to && part.to > from)) {
    for (const [i, place] of places.entries()) {
      const id = ids[i] ?? 0
      if (id >= from && id <= to && id > (line.at(-1)?.id ?? -1)) line.push({ id, place })
    }
  }
  return line
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const metresOf = (line: Line): number =>
  line.reduce((all, { place }, i) => all + metresBetween(line[i - 1]?.place ?? place, place), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function placeAt({ parts }: ActivitySavedWay, id: number): LinePlace | null {
  const part = parts.find(({ from, to }) => from <= id && id <= to)
  const at = part?.ids.findLastIndex((one) => one <= id) ?? -1
  return part?.places[Math.max(0, at)] ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function putDots(fixes: Fixes, corrections: Correction[]): number[] {
  const { is, stands } = saidOf(fixes, corrections)
  return [...stands.keys()].filter((id) => is[id] === 'straight')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shapedBy(shaped: MapShaped, { made, put }: Dots): { said: Correction | null; made: number[] } {
  const { did, dot } = shaped
  const [before, after] = [dot.before?.id ?? null, dot.after?.id ?? null]
  const others = made.filter((id) => id !== dot.id)
  if (did === 'added') return { said: null, made: [...others, dot.id] }
  if (did === 'moved') return { said: bentTo({ id: dot.id, before, after }, shaped.to), made: others }
  const isOnlyMade = made.includes(dot.id) && !put.includes(dot.id)
  if (isOnlyMade || before === null || after === null) return { said: null, made: others }
  return { said: straightOver({ before, after }), made: others }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withMore(line: Line): Line {
  const least = line.length === 2 ? 1 : 0
  return line.flatMap((next, i) => {
    const before = line[i - 1]
    if (!before) return [next]
    const wanted = Math.max(least, Math.floor(metresBetween(before.place, next.place) / ACTIVITY_EDIT.dotsApartM))
    const count = Math.min(next.id - before.id - 1, wanted)
    const more = Array.from({ length: Math.max(0, count) }, (_, k) => {
      const share = (k + 1) / (count + 1)
      return {
        id: before.id + Math.round((next.id - before.id) * share),
        place: onTheWay(before.place, next.place, share),
      }
    })
    return [...more, next]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const onTheWay = (from: LinePlace, to: LinePlace, share: number): LinePlace => ({
  lat: from.lat + (to.lat - from.lat) * share,
  lon: from.lon + (to.lon - from.lon) * share,
})
