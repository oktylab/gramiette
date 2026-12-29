import { type Block, blocksOf } from './blocks'
import { type FootShade, footShadeOf } from './footShade'
import { groundOf } from './groundHeights'
import { farMeshOf, type Mesh, meshOf, type MeshSite, type Part } from './houseMesh'
import { housesOf } from './houses'
import { metresAcross, type Square } from './square'

// Tiles whose houses stay read, for the parts of them that are asked for next.
const KEPT = 24

export interface HouseOrder {
  id: number
  square: Square
  /** the tile with the houses, and the one with the heights of the ground */
  bytes: { ways: ArrayBuffer; ground: ArrayBuffer }
  /** one part of it from near; without it the whole tile from far, with the shade at its feet */
  near: { part: number; level: number } | null
}

export interface HouseTile extends Mesh {
  parts: Part[]
  foot: FootShade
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
async function read({ square, bytes }: HouseOrder): Promise<Read> {
  const groundAt = await groundOf(square, bytes.ground)
  const site = { across: metresAcross(square), groundAt, base: groundAt({ x: 0.5, y: 0.5 }) }
  return { blocks: blocksOf(housesOf(bytes.ways), site), site }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function make(order: HouseOrder): Promise<HouseTile | Mesh> {
  const { blocks, site } = await tiles.read(order)
  const { near } = order
  if (near)
    return meshOf(
      blocks.filter(({ part, isBeside }) => part === near.part && !isBeside),
      near.level,
      site,
    )
  const { across, base } = site
  const mesh = farMeshOf(blocks, site)
  return { ...mesh, foot: footShadeOf(blocks, mesh.parts, across), across, base }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function answer(id: number, made: HouseAnswer['made']): void {
  const meshes = made ? [made, ...('foot' in made ? [made.foot] : [])] : []
  const message: HouseAnswer = { id, made }
  postMessage(message, { transfer: meshes.flatMap(({ corners, order }) => [corners.buffer, order.buffer]) })
}

addEventListener('message', ({ data }: MessageEvent<HouseOrder>) => {
  make(data).then(
    (made) => answer(data.id, made),
    () => answer(data.id, null),
  )
})
