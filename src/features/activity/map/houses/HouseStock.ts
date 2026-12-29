import { FOOT } from '@/page/map/footShade'
import { type Mesh, type Part, WRITTEN } from '@/page/map/houseMesh'
import { houseTiles } from '@/page/map/houseTiles'
import type { Square } from '@/page/map/square'

// Tiles, and parts of them from near, that stay ready although they are out of sight.
const SPARE_TILES = 12
const SPARE_PARTS = 120
// Bytes that go to the graphics chip with one picture, or it would take too long. One that is larger goes alone.
const AT_ONCE = 3_000_000
const TILES_FIRST = 1_000_000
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

interface Arrival {
  bytes: number
  add: (gl: WebGL2RenderingContext) => void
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
  /** how old it was, in seconds, when the ground was last painted with its shade */
  shadedAt: number
  cameAt: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses that lie on the graphics chip, and those on their way to it.
export class HouseStock {
  private readonly came: () => void
  // What was made and goes to the graphics chip with the next picture. In between, the chip belongs to the map.
  private readonly arrived: Arrival[] = []
  // What the last picture asked for and did not get, the least number first. The others are not begun any more.
  private wanted = new Map<string, number>()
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
    // whole tiles come before any part, in the order they are asked for
    if (!tile) this.wanted.set(key, this.wanted.size - TILES_FIRST)
    if (tile === undefined) void this.ask(key, square)
    if (!tile) return null
    this.tiles.delete(key)
    this.tiles.set(key, tile)
    return tile
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A part as fine as it is wanted, or as fine as it is there. Null for the one of the whole tile. The one that is the
  // least `far` away is made first.
  part(tile: Ready, part: number, level: number, far = 0): Body | null {
    for (let finer = level; finer > 0; finer--) {
      const key = `${tile.key}/${part}/${finer}`
      const body = this.parts.get(key)
      if (!body && finer === level) this.wanted.set(key, far)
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
  // At the start of a picture. A few at a time.
  take(gl: WebGL2RenderingContext): void {
    this.wanted = new Map()
    let bytes = 0
    for (let next = this.arrived[0]; next && (!bytes || bytes + next.bytes <= AT_ONCE); next = this.arrived[0]) {
      this.arrived.shift()
      next.add(gl)
      bytes += next.bytes
    }
    if (this.arrived.length) this.came()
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
    const made = await houseTiles.load(square, () => this.wanted.get(key) ?? null)
    if (this.tiles.get(key) !== null) return
    if (!made) return this.retry(key)
    const { across, base, parts } = made
    // the two go one after the other, for together they are the most that ever goes to the chip
    let feet: Body | null = null
    this.arrived.push(
      { bytes: bytesOf(made.foot), add: (gl) => void (feet = bodyOf(gl, made.foot, AS_FOOT)) },
      {
        bytes: bytesOf(made),
        add: (gl) => {
          if (!feet) return
          const foot = { ...feet, parts: made.foot.parts }
          const body = bodyOf(gl, made, AS_HOUSE)
          const cameAt = performance.now()
          this.tiles.set(key, { ...body, key, square, foot, across, base, parts, since: null, shadedAt: 0, cameAt })
        },
      },
    )
    this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One that nobody wanted any longer may be asked for again at once. One that failed waits.
  private retry(key: string): void {
    if (this.wanted.has(key)) setTimeout(() => this.tiles.delete(key), RETRY_MS)
    else this.tiles.delete(key)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askPart(tile: Ready, near: { part: number; level: number }): Promise<void> {
    const key = `${tile.key}/${near.part}/${near.level}`
    this.parts.set(key, null)
    const made = await houseTiles.loadPart(tile.square, near, () => this.wanted.get(key) ?? null)
    if (this.parts.get(key) !== null) return
    if (!made) return void this.parts.delete(key)
    this.arrived.push({
      bytes: bytesOf(made),
      add: (gl) => void this.parts.set(key, bodyOf(gl, made, AS_HOUSE)),
    })
    this.came()
  }
}

const bytesOf = ({ corners, order }: Mesh): number => corners.byteLength + order.byteLength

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
