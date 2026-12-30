import type { Bendable } from '@/features/activity/map/way/points/Handles'
import type { SavedWay } from '@/features/activity/parts/useParts'
import type { Place } from '@/rules/activity/distance'
import { metresBetween } from '@/rules/activity/distance'
import type { Tile } from '@/features/activity/edit/tiles/tilesOf'

type Line = Bendable['line']

// Metres between two places by which a line can be bent, also where it goes straight on for long.
const APART = 10

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What of a tile can be bent on the map; null for a stop, which is one place, and for what is no part of the way.
export function bendableOf(way: SavedWay, tiles: Tile[], tile: Tile, kept: number[]): Bendable | null {
  if (tile.is === 'stop' || tile.is === 'out') return null
  const [before, after] = [tiles[tiles.indexOf(tile) - 1], tiles[tiles.indexOf(tile) + 1]]
  const line = lineOf(way, tile)
  return {
    line: withMore(line),
    // next to what does not count, the way begins or ends
    isStart: !before || before.is === 'out',
    isEnd: !after || after.is === 'out',
    // one that leads nowhere yet is pulled by its far end too
    isGuess: tile.is === 'guess' || metresOf(line) < APART,
    kept,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The places of a tile as they are drawn, each with its number among those of the phone. What only touches the tile has the
// place of their border too, but where the phone saw it and not where somebody put it.
export function lineOf({ parts }: SavedWay, { from, to }: Tile): Line {
  const line: Line = []
  for (const { places, ids } of parts.filter((part) => part.from < to && part.to > from)) {
    for (const [i, place] of places.entries()) {
      const id = ids[i] ?? 0
      if (id >= from && id <= to && id > (line.at(-1)?.id ?? -1)) line.push({ id, place })
    }
  }
  return line
}

export const metresOf = (line: Line): number =>
  line.reduce((all, { place }, i) => all + metresBetween(line[i - 1]?.place ?? place, place), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the line goes straight from one place to a far one, the places the phone had meanwhile lie evenly on it. A line
// with two ends alone gets one between them, by which it can be pulled away.
function withMore(line: Line): Line {
  const least = line.length === 2 ? 1 : 0
  return line.flatMap((next, i) => {
    const before = line[i - 1]
    if (!before) return [next]
    const wanted = Math.max(least, Math.floor(metresBetween(before.place, next.place) / APART))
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

const onTheWay = (from: Place, to: Place, share: number): Place => ({
  lat: from.lat + (to.lat - from.lat) * share,
  lon: from.lon + (to.lon - from.lon) * share,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where somebody was when the phone said this place, on the line as it is drawn.
export function placeAt({ parts }: SavedWay, id: number): Place | null {
  const part = parts.find(({ from, to }) => from <= id && id <= to)
  const at = part?.ids.findLastIndex((one) => one <= id) ?? -1
  return part?.places[Math.max(0, at)] ?? null
}
