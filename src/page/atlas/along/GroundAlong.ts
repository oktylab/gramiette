import { MAP_ZOOM } from '@/config/map'
import type { Fixes } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { squareAt } from '@/page/atlas/tiles/square'
import { tileStore } from '@/page/atlas/tiles/tileStore'
import type { Place } from '@/rules/activity/line/line'
import { type Heights, heightsOf, metresAt } from './groundHeights'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GroundAlong {
  private readonly tiles = new Map<string, Promise<Heights>>()
  private id: string | null = null
  private metres: (number | null)[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async of(id: string, { lat, lon, ground }: Fixes): Promise<(number | null)[] | undefined> {
    if (id !== this.id) Object.assign(this, { id, metres: [] })
    const { metres } = this
    const known = metres.length
    const next = await Promise.all(lat.slice(known).map((at, i) => this.at({ lat: at, lon: lon[known + i] ?? 0 })))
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
      this.tiles.delete(key)
      return null
    })
  }
}
