import { type Block, blocksOf } from './blocks'
import { groundOf } from './groundHeights'
import { lightOf } from './houseLight'
import { farMeshOf, type Mesh, meshOf, type MeshSite, type Part } from './houseMesh'
import { type House, housesOf } from './houses'
import { metresAcross, type Square, tileUrl } from './square'
import { tileStore } from './tileStore'

// Tiles whose houses stay read, for the parts of them that are asked for next.
const KEPT = 8

export interface HouseOrder {
  id: number
  square: Square
  /** the address of the tiles with the houses */
  ways: string
  /** one part of it from near; without it the whole tile from far, with its light */
  near: { part: number; level: number } | null
}

export interface HouseTile extends Mesh {
  parts: Part[]
  light: Uint8Array
  /** metres that the tile is wide */
  across: number
  /** metres above the sea that the heights are counted from */
  base: number
}

export interface HouseAnswer {
  id: number
  /** null when it could not be loaded */
  made: HouseTile | Mesh | null
}

interface Read {
  houses: House[]
  blocks: Block[]
  site: MeshSite
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The tiles that were asked for last, so that a part of one from near does not read all of it again.
class ReadTiles {
  private readonly known = new Map<string, Promise<Read>>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  read(order: HouseOrder): Promise<Read> {
    const { known } = this
    const { x, y } = order.square
    const key = `${x}/${y}`
    const reading = known.get(key) ?? read(order)
    known.delete(key)
    known.set(key, reading)
    reading.catch(() => known.delete(key))
    for (const oldest of [...known.keys()].slice(0, -KEPT)) known.delete(oldest)
    return reading
  }
}

const tiles = new ReadTiles()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function read({ square, ways }: HouseOrder): Promise<Read> {
  const [bytes, groundAt] = await Promise.all([tileStore.load(tileUrl(ways, square)), groundOf(square)])
  const houses = housesOf(bytes)
  const site = { across: metresAcross(square), groundAt, base: groundAt({ x: 0.5, y: 0.5 }) }
  return { houses, blocks: blocksOf(houses, site), site }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function make(order: HouseOrder): Promise<HouseTile | Mesh> {
  const { houses, blocks, site } = await tiles.read(order)
  const { near } = order
  if (near)
    return meshOf(
      blocks.filter(({ part }) => part === near.part),
      near.level,
      site,
    )
  const { across, base } = site
  return { ...farMeshOf(blocks, site), light: lightOf(houses, across), across, base }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function answer(id: number, made: HouseAnswer['made']): void {
  const parts = made ? [made.corners.buffer, made.order.buffer, ...('light' in made ? [made.light.buffer] : [])] : []
  const message: HouseAnswer = { id, made }
  postMessage(message, { transfer: parts })
}

addEventListener('message', ({ data }: MessageEvent<HouseOrder>) => {
  make(data).then(
    (made) => answer(data.id, made),
    () => answer(data.id, null),
  )
})
