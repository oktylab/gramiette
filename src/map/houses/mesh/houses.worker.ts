import { type FootShade, footShadeOf } from '@/map/houses/shade/footShade'
import { groundOf, groundSquareOf, type Heights, heightsOf } from '@/page/atlas/along/groundHeights'
import { metresAcross, type Square } from '@/page/atlas/tiles/square'
import { type Block, blocksOf } from './blocks'
import { housesOf } from './housesOf'
import { farMeshOf, meshOf } from './meshOf'
import type { Mesh, Part } from './MeshPile'
import type { MeshSite } from './written'

const GROUNDS = 4

export interface HouseOrder {
  id: number
  square: Square
  bytes: { ways: ArrayBuffer; ground: ArrayBuffer } | null
  near: { part: number; level: number } | null
  dropped: string[]
}

export interface HouseTile extends Mesh {
  parts: Part[]
  foot: FootShade
  across: number
  base: number
}

export interface HouseAnswer {
  id: number
  made: HouseTile | Mesh | null
}

interface Read {
  blocks: Block[][]
  site: MeshSite
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
