import { MAP_ZOOM } from '@/config/map'
import type { Fixes } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import type { Place } from '@/rules/activity/distance'
import { type Heights, heightsOf, metresAt } from './groundHeights'
import { squareAt } from './square'
import { tileStore } from './tiles/tileStore'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How high the downloaded map says the ground is under each place of a way that grows. It is kept with them: the height is
// worked out from it, and has to come out the same when the map is long gone.
export class GroundAlong {
  private readonly tiles = new Map<string, Promise<Heights>>()
  private id: string | null = null
  private metres: (number | null)[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Nothing where no map was downloaded. What it said before it was deleted still holds.
  async of(id: string, { lat, lon, ground }: Fixes): Promise<(number | null)[] | undefined> {
    if (id !== this.id) Object.assign(this, { id, metres: [] })
    const { metres } = this
    const known = metres.length
    const next = await Promise.all(lat.slice(known).map((at, i) => this.at({ lat: at, lon: lon[known + i] ?? 0 })))
    // the same places may be asked for twice before the map has answered
    metres.splice(known, next.length, ...next)
    const said = lat.map((_, i) => metres[i] ?? ground?.[i] ?? null)
    return said.some((one) => one !== null) ? said : undefined
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async at(place: Place): Promise<number | null> {
    const { x, y } = squareAt(place, MAP_ZOOM.ground, 'exact')
    const heights = await this.tile(Math.floor(x), Math.floor(y))
    const height = heights && metresAt(heights, x % 1, y % 1)
    return height === null ? null : tenths(height)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tile(x: number, y: number): Promise<Heights | null> {
    const key = `${x},${y}`
    const read = this.tiles.get(key) ?? tileStore.load('ground', { z: MAP_ZOOM.ground, x, y }).then(heightsOf)
    this.tiles.set(key, read)
    return read.catch(() => {
      // the map may still be downloaded on the way
      this.tiles.delete(key)
      return null
    })
  }
}
