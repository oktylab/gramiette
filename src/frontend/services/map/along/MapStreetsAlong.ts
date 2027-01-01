import type { Fixes, StreetLine } from '@/shared/schemas/activity/activityTrack'
import { keyOf, type MapSquare } from '@/frontend/utils/map/mapSquare'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import {
  cellAt,
  squaresIn,
  streetLine,
  streetsNear,
  streetsOf,
  type MapTileStreet,
} from '@/frontend/utils/map/mapStreets'
import { mapCorners } from '@/frontend/utils/map/mapCorners'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapStreetsAlong {
  private readonly tiles = new Map<string, Promise<MapTileStreet[]>>()
  private id: string | null = null
  private cells = new Set<string>()
  private lines: StreetLine[] | undefined
  private known = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async of(id: string, fixes: Fixes): Promise<StreetLine[] | undefined> {
    if (id !== this.id) Object.assign(this, { id, cells: new Set(), lines: undefined, known: 0 })
    const { cells, known } = this
    const before = cells.size
    const squares = new Map<string, MapSquare>()
    for (let i = known; i < fixes.t.length; i++) this.see({ lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 })
    this.known = fixes.t.length
    if (cells.size === before) return this.lines
    for (const cell of cells) for (const square of squaresIn(cell)) squares.set(keyOf(square), square)
    const streets = (await Promise.all([...squares.values()].map((square) => this.tile(square)))).flat()
    this.lines = mapCorners(streets.flatMap((street) => streetsNear(street, cells))).map(streetLine)
    return this.lines
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private see(place: { lat: number; lon: number }): void {
    const { size, column, row } = cellAt(place)
    for (const right of [-1, 0, 1])
      for (const down of [-1, 0, 1]) this.cells.add(`${size},${column + right},${row + down}`)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tile(square: MapSquare): Promise<MapTileStreet[]> {
    const key = keyOf(square)
    const read =
      this.tiles.get(key) ??
      mapTileStore
        .load('ways', square)
        .then((tile) => streetsOf(tile, square))
        .catch(() => {
          this.tiles.delete(key)
          return []
        })
    this.tiles.set(key, read)
    return read
  }
}
