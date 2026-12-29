import { type Block, blocksOf } from './building/blocks'
import { type FootShade, footShadeOf } from './footShade'
import { groundOf, groundSquareOf, type Heights, heightsOf } from './groundHeights'
import { farMeshOf, type Mesh, meshOf, type MeshSite, type Part } from './houseMesh'
import { housesOf } from './houses'
import { metresAcross, type Square } from './square'

// Pictures with the heights of the ground that stay read: 16 tiles with houses lie in each.
const GROUNDS = 4

export interface HouseOrder {
  id: number
  square: Square
  /** the tile with the houses, and the one with the heights of the ground; null where the tile is still read */
  bytes: { ways: ArrayBuffer; ground: ArrayBuffer } | null
  /** one part of it from near; without it the whole tile from far, with the shade at its feet */
  near: { part: number; level: number } | null
  /** the tiles that need not stay read any longer */
  dropped: string[]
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
  /** null when it could not be made */
  made: HouseTile | Mesh | null
}

interface Read {
  blocks: Block[][]
  site: MeshSite
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was read stays, so that a part of a tile from near does not read all of it again. The page says for how long.
class ReadTiles {
  private readonly tiles = new Map<string, Promise<Read>>()
  private readonly grounds = new Map<string, Promise<Heights>>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async tile({ square, bytes, dropped }: HouseOrder): Promise<Read> {
    for (const key of dropped) this.tiles.delete(key)
    const key = keyOf(square)
    if (bytes) this.tiles.set(key, this.read(square, bytes))
    const reading = this.tiles.get(key)
    if (!reading) throw new Error('This tile was not sent.')
    return reading
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async read(square: Square, { ways, ground }: { ways: ArrayBuffer; ground: ArrayBuffer }): Promise<Read> {
    const groundAt = groundOf(square, await this.heights(square, ground))
    const site = { across: metresAcross(square), groundAt, base: groundAt(0.5, 0.5) }
    return { blocks: blocksOf(housesOf(ways), site), site }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private heights(square: Square, bytes: ArrayBuffer): Promise<Heights> {
    const { grounds } = this
    const key = keyOf(groundSquareOf(square))
    const reading = grounds.get(key) ?? heightsOf(bytes)
    grounds.delete(key)
    grounds.set(key, reading)
    reading.catch(() => grounds.delete(key))
    for (const oldest of [...grounds.keys()].slice(0, -GROUNDS)) grounds.delete(oldest)
    return reading
  }
}

const tiles = new ReadTiles()

const keyOf = ({ x, y }: Square): string => `${x}/${y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function make(order: HouseOrder): Promise<HouseTile | Mesh> {
  const { blocks, site } = await tiles.tile(order)
  const { near } = order
  if (near) return meshOf(blocks[near.part] ?? [], near.level, site)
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
