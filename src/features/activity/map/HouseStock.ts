import { FOOT } from '@/page/map/footShade'
import { type Mesh, type Part, WRITTEN } from '@/page/map/houseMesh'
import { houseTiles } from '@/page/map/houseTiles'
import type { Square } from '@/page/map/square'

// Tiles, and parts of them from near, that stay ready although they are out of sight.
const SPARE_TILES = 12
const SPARE_PARTS = 120
// Parts that are asked for at the same time: a finger that is quick has passed the others by before they come.
const AT_ONCE = 4
const RETRY_MS = 4000
const BYTES = 2

// How the numbers of a corner reach the graphics chip: small ones of 8 bits as shares of one.
interface Written {
  numbers: number
  parts: { size: number; isSmall: boolean; from: number }[]
}
const AS_HOUSE: Written = {
  numbers: WRITTEN.numbers,
  parts: [
    { size: 4, isSmall: false, from: 0 },
    { size: 4, isSmall: true, from: 8 },
    { size: 2, isSmall: false, from: 12 },
  ],
}
const AS_FOOT: Written = {
  numbers: FOOT.numbers,
  parts: [
    { size: 2, isSmall: false, from: 0 },
    { size: 4, isSmall: true, from: 4 },
    { size: 2, isSmall: false, from: 8 },
  ],
}

export interface Body {
  body: WebGLVertexArrayObject
  buffers: WebGLBuffer[]
  count: number
}

export interface Ready extends Body {
  key: string
  square: Square
  /** the shade at the feet of its houses, the parts in the same order */
  foot: Body & { parts: { first: number; count: number }[] }
  across: number
  base: number
  parts: Part[]
  /** when it was first shown; null as long as the ground under it is not there */
  since: number | null
  cameAt: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses that lie on the graphics chip, and those on their way to it.
export class HouseStock {
  // The address of the tiles with the houses.
  ways = ''
  private readonly came: () => void
  // What was made and goes to the graphics chip with the next picture. In between, the chip belongs to the map.
  private readonly arrived: ((gl: WebGL2RenderingContext) => 'tile' | 'part')[] = []
  // The ones asked for are null until they are there. The last one used stands last.
  private readonly tiles = new Map<string, Ready | null>()
  private readonly parts = new Map<string, Body | null>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(came: () => void) {
    this.came = came
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get all(): Ready[] {
    return [...this.tiles.values()].filter((tile) => tile !== null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // All that was on the chip is gone with it.
  forget(): void {
    this.tiles.clear()
    this.parts.clear()
    this.arrived.length = 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tile(square: Square): Ready | null {
    const key = `${square.x}/${square.y}`
    const tile = this.tiles.get(key)
    if (tile === undefined) void this.ask(key, square)
    if (!tile) return null
    this.tiles.delete(key)
    this.tiles.set(key, tile)
    return tile
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A part as fine as it is wanted, or as fine as it is there. Null for the one of the whole tile.
  part(tile: Ready, part: number, level: number): Body | null {
    for (let finer = level; finer > 0; finer--) {
      const key = `${tile.key}/${part}/${finer}`
      const body = this.parts.get(key)
      if (body === undefined && finer === level) void this.askPart(tile, { part, level })
      if (!body) continue
      this.parts.delete(key)
      this.parts.set(key, body)
      return body
    }
    return null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A few at a time, or one picture would take too long. Says whether a whole tile was among them.
  take(gl: WebGL2RenderingContext): boolean {
    const things = this.arrived.splice(0, AT_ONCE).map((add) => add(gl))
    if (this.arrived.length) this.came()
    return things.includes('tile')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Lets go what is long out of sight. What is in sight was used last and stands at the end.
  tidy(gl: WebGL2RenderingContext, inSight: { tiles: number; parts: number }): void {
    for (const [key, tile] of oldestOf(this.tiles, inSight.tiles + SPARE_TILES)) {
      drop(gl, tile)
      drop(gl, tile.foot)
      this.tiles.delete(key)
    }
    for (const [key, body] of oldestOf(this.parts, inSight.parts + SPARE_PARTS)) {
      drop(gl, body)
      this.parts.delete(key)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask(key: string, square: Square): Promise<void> {
    this.tiles.set(key, null)
    const made = await houseTiles.load({ square, ways: this.ways })
    if (this.tiles.get(key) !== null) return
    if (!made) return void setTimeout(() => this.tiles.delete(key), RETRY_MS)
    const { across, base, parts } = made
    this.arrived.push((gl) => {
      const foot = { ...bodyOf(gl, made.foot, AS_FOOT), parts: made.foot.parts }
      const body = bodyOf(gl, made, AS_HOUSE)
      this.tiles.set(key, { ...body, key, square, foot, across, base, parts, since: null, cameAt: performance.now() })
      return 'tile'
    })
    this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askPart(tile: Ready, near: { part: number; level: number }): Promise<void> {
    if ([...this.parts.values()].filter((body) => body === null).length >= AT_ONCE) return
    const key = `${tile.key}/${near.part}/${near.level}`
    this.parts.set(key, null)
    const made = await houseTiles.loadPart({ square: tile.square, ways: this.ways }, near)
    if (this.parts.get(key) !== null) return
    if (!made) return void this.parts.delete(key)
    this.arrived.push((gl) => {
      this.parts.set(key, bodyOf(gl, made, AS_HOUSE))
      return 'part'
    })
    this.came()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bodyOf(gl: WebGL2RenderingContext, { corners, order }: Mesh, { numbers, parts }: Written): Body {
  const body = gl.createVertexArray()
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  const [places = null, triangles = null] = buffers
  gl.bindVertexArray(body)
  gl.bindBuffer(gl.ARRAY_BUFFER, places)
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  for (const [at, { size, isSmall, from }] of parts.entries()) {
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, isSmall ? gl.BYTE : gl.SHORT, isSmall, numbers * BYTES, from)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return { body, buffers, count: order.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Those beyond `most`, the ones used longest ago first. What is still on its way does not count.
function oldestOf<Thing>(things: Map<string, Thing | null>, most: number): [string, Thing][] {
  const ready = [...things].flatMap(([key, thing]): [string, Thing][] => (thing ? [[key, thing]] : []))
  return ready.slice(0, Math.max(0, ready.length - most))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drop(gl: WebGL2RenderingContext, { body, buffers }: Body): void {
  gl.deleteVertexArray(body)
  for (const buffer of buffers) gl.deleteBuffer(buffer)
}
