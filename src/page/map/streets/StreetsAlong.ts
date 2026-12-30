import { MAP_ZOOM } from '@/config/map'
import type { Fixes, StreetLine } from '@/domain/activity'
import { type Square, metresAcross, placeIn, squareAt } from '@/page/map/square'
import { tileStore } from '@/page/map/tiles/tileStore'
import { type Dot, STEPS, streetsOf, type TileStreet } from './streetTile'
import { withCorners } from './withCorners'

// Streets are taken in squares of that many metres around every place of the phone, with those beside them.
const AROUND_M = 45
const EXACT = 1e6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The streets of the downloaded map around a way that grows. They are kept with it: the line leans on them, and has to come out
// the same when the map is long gone.
export class StreetsAlong {
  private readonly tiles = new Map<string, Promise<TileStreet[]>>()
  private id: string | null = null
  private cells = new Set<string>()
  private lines: StreetLine[] | undefined
  private known = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The same list until somebody comes to a new corner; none where no map was downloaded.
  async of(id: string, fixes: Fixes): Promise<StreetLine[] | undefined> {
    if (id !== this.id) Object.assign(this, { id, cells: new Set(), lines: undefined, known: 0 })
    const { cells, known } = this
    const before = cells.size
    const squares = new Map<string, Square>()
    for (let i = known; i < fixes.t.length; i++) this.see({ lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 })
    this.known = fixes.t.length
    if (cells.size === before) return this.lines
    for (const cell of cells) for (const square of squaresOf(cell)) squares.set(`${square.x},${square.y}`, square)
    const streets = (await Promise.all([...squares.values()].map((square) => this.tile(square)))).flat()
    this.lines = withCorners(streets.flatMap((street) => near(street, cells))).map(toLine)
    return this.lines
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private see(place: { lat: number; lon: number }): void {
    const { x, y } = squareAt(place, MAP_ZOOM.ways, 'exact')
    const size = cellSize(y)
    const [column, row] = [Math.floor((x * STEPS) / size), Math.floor((y * STEPS) / size)]
    for (const right of [-1, 0, 1])
      for (const down of [-1, 0, 1]) this.cells.add(`${size},${column + right},${row + down}`)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tile(square: Square): Promise<TileStreet[]> {
    const key = `${square.x},${square.y}`
    const read =
      this.tiles.get(key) ??
      tileStore
        .load('ways', square)
        .then((tile) => streetsOf(tile, square))
        .catch(() => {
          // the map may still be downloaded on the way
          this.tiles.delete(key)
          return []
        })
    this.tiles.set(key, read)
    return read
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A whole number that is the same in a whole band of the earth, so that the squares of one way fit each other.
function cellSize(y: number): number {
  const band = Math.floor(y / 256) * 256
  return Math.round(AROUND_M / (metresAcross({ z: MAP_ZOOM.ways, x: 0, y: band }) / STEPS))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function squaresOf(cell: string): Square[] {
  const [size = 1, column = 0, row = 0] = cell.split(',').map(Number)
  const [left, top] = [column * size, row * size].map((step) => Math.floor(step / STEPS))
  const [right, bottom] = [(column + 1) * size, (row + 1) * size].map((step) => Math.floor(step / STEPS))
  return [...new Set([left, right])].flatMap((x = 0) =>
    [...new Set([top, bottom])].map((y = 0) => ({ z: MAP_ZOOM.ways, x, y })),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The pieces of a street with a side in one of the squares.
function near(street: TileStreet, cells: Set<string>): TileStreet[] {
  const [first] = street.dots
  const size = first ? cellSize(first.y / STEPS) : 1
  const isIn = ({ x, y }: Dot): boolean => cells.has(`${size},${Math.floor(x / size)},${Math.floor(y / size)}`)
  const pieces: Dot[][] = []
  let isGoingOn = false
  for (const [i, to] of street.dots.entries()) {
    const from = street.dots[i - 1]
    if (!from) continue
    const steps = Math.ceil((2 * Math.hypot(to.x - from.x, to.y - from.y)) / size) + 1
    const isNear = Array.from({ length: steps + 1 }, (_, k) => k / steps).some((share) =>
      isIn({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }),
    )
    if (isNear && isGoingOn) pieces.at(-1)?.push(to)
    else if (isNear) pieces.push([from, to])
    isGoingOn = isNear
  }
  return pieces.map((dots) => ({ ...street, dots }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toLine({ kind, dots }: TileStreet): StreetLine {
  const places = dots.map(({ x, y }) => placeIn({ z: MAP_ZOOM.ways, x: 0, y: 0 }, x / STEPS, y / STEPS))
  const exact = (degrees: number): number => Math.round(degrees * EXACT) / EXACT
  return { kind, lat: places.map(({ lat }) => exact(lat)), lon: places.map(({ lon }) => exact(lon)) }
}
