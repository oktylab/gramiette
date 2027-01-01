import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { MAP_ZOOM } from '@/frontend/config/map/map'
import { tenths } from '@/shared/utils/numbers'
import { packWith } from '@/frontend/utils/map/mapPacks'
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
  private seen: number[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async of(id: string, { lat, lon, ground }: Fixes): Promise<(number | null)[] | undefined> {
    if (id !== this.id) Object.assign(this, { id, metres: [], seen: [] })
    const late = this.seen.findIndex((at, i) => at !== lat[i])
    const metres = late < 0 ? this.metres : this.metres.slice(0, late)
    const known = metres.length
    const height = (i: number): Promise<number | null> => this.at({ lat: lat[i] ?? 0, lon: lon[i] ?? 0 })
    const next = await Promise.all(lat.slice(known).map((_, i) => height(known + i)))
    const hasMapNow = metres.at(-1) === null && next.some((one) => one !== null)
    const before = hasMapNow ? await Promise.all(metres.map((one, i) => one ?? height(i))) : metres
    const all = [...before, ...next]
    Object.assign(this, { metres: all, seen: lat })
    const said = lat.map((_, i) => ground?.[i] ?? all[i] ?? null)
    return said.some((one) => one !== null) ? said : undefined
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  unmapped({ lat, lon }: Fixes, ground: (number | null)[] = []): string[] {
    const lacking = lat.flatMap((at, i) => (typeof ground[i] === 'number' ? [] : [{ lat: at, lon: lon[i] ?? 0 }]))
    const squares = lacking.map((place) => squareAt(place, MAP_ZOOM.ground))
    const unread = squares.filter((square) => !this.tiles.has(keyOf(square)))
    return [...new Set(unread.flatMap((square) => packWith('ground', square) ?? []))]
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
