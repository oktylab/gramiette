import { metresBetween } from '@/rules/activity/distance'
import type { Town } from './townsOn'

// West, south, east and north.
export type Edges = readonly [west: number, south: number, east: number, north: number]

interface Seen {
  zoom: number
  edges: Edges
}

interface Known {
  town: Town
  /** the farthest zoom from which it could be read */
  from: number
  isRead: boolean
}

// metres between two that have the same name; the map draws one and the same a little elsewhere on each zoom
const SAME_M = 5000
// zooms farther out than that, and it is still not forgotten
const FARTHER = 0.7

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Which towns the map writes changes with every step of a finger, because names make room for each other. So those that could
// be read once are kept as long as somebody is around them.
export class KnownTowns {
  private all: Known[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  see(read: Town[], { zoom, edges }: Seen): void {
    const before = this.all.map((one) => ({ ...one, isRead: false }))
    for (const town of read) {
      const known = before.find((one) => isSame(one.town, town))
      if (known) Object.assign(known, { isRead: true, from: Math.min(known.from, zoom) })
      else before.push({ town, from: zoom, isRead: true })
    }
    this.all = before
      .filter(({ town, from }) => zoom >= from - FARTHER && isAround(edges, town))
      .toSorted((a, b) => a.town.rank - b.town.rank)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The largest first: those that can be read now, and those that have a pin.
  toPin(hasPin: (town: Town) => boolean): Town[] {
    return this.all.filter(({ town, isRead }) => isRead || hasPin(town)).map(({ town }) => town)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The same town where it was known first.
  asKnown(town: Town): Town {
    return this.all.find((one) => isSame(one.town, town))?.town ?? town
  }
}

const isSame = (one: Town, other: Town): boolean => one.name === other.name && metresBetween(one, other) < SAME_M

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// On the screen, or as far beside it as it is large.
function isAround([west, south, east, north]: Edges, { lat, lon }: Town): boolean {
  const [wide, high] = [east - west, north - south]
  return lon > west - wide && lon < east + wide && lat > south - high && lat < north + high
}
