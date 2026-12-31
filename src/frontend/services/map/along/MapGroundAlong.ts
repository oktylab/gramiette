import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { MAP_ZOOM } from '@/frontend/config/map/map'
import { tenths } from '@/shared/utils/numbers'
import { keyOf, squareAt } from '@/frontend/utils/map/mapSquare'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { type MapHeights, metresAt } from '@/frontend/utils/map/mapHeights'
import { mapHeightPicture } from './mapHeightPicture'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapGroundAlong {
  private readonly tiles = new Map<string, Promise<MapHeights>>()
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
  private async at(place: LinePlace): Promise<number | null> {
    const { x, y } = squareAt(place, MAP_ZOOM.ground, 'exact')
    const heights = await this.tile(Math.floor(x), Math.floor(y))
    const height = heights && metresAt(heights, x % 1, y % 1)
    return height === null ? null : tenths(height)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tile(x: number, y: number): Promise<MapHeights | null> {
    const key = keyOf({ x, y })
    const read = this.tiles.get(key) ?? mapTileStore.load('ground', { z: MAP_ZOOM.ground, x, y }).then(mapHeightPicture)
    this.tiles.set(key, read)
    return read.catch(() => {
      this.tiles.delete(key)
      return null
    })
  }
}
