import { LIGHT } from '@/page/map/houseLight'
import { type Mesh, type Part, WRITTEN } from '@/page/map/houseMesh'
import { houseTiles } from '@/page/map/houseTiles'
import type { Square } from '@/page/map/square'

// Tiles, and parts of them from near, that stay ready although they are out of sight.
const SPARE_TILES = 4
const SPARE_PARTS = 40
// Parts that are asked for at the same time: a finger that is quick has passed the others by before they come.
const AT_ONCE = 4
const RETRY_MS = 4000
const BYTES = 2

export interface Body {
  body: WebGLVertexArrayObject
  buffers: WebGLBuffer[]
  count: number
}

export interface Ready extends Body {
  key: string
  square: Square
  light: WebGLTexture
  across: number
  base: number
  parts: Part[]
  /** when it was there first */
  since: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses that lie on the graphics chip, and those on their way to it.
export class HouseStock {
  // The address of the tiles with the houses.
  ways = ''
  private readonly came: (thing: 'tile' | 'part') => void
  // The ones asked for are null until they are there. The last one used stands last.
  private readonly tiles = new Map<string, Ready | null>()
  private readonly parts = new Map<string, Body | null>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(came: (thing: 'tile' | 'part') => void) {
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
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tile(gl: WebGL2RenderingContext, square: Square): Ready | null {
    const key = `${square.x}/${square.y}`
    const tile = this.tiles.get(key)
    if (tile === undefined) void this.ask(gl, key, square)
    if (!tile) return null
    this.tiles.delete(key)
    this.tiles.set(key, tile)
    return tile
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A part as fine as it is wanted, or as fine as it is there. Null for the one of the whole tile.
  part(gl: WebGL2RenderingContext, tile: Ready, part: number, level: number): Body | null {
    for (let finer = level; finer > 0; finer--) {
      const key = `${tile.key}/${part}/${finer}`
      const body = this.parts.get(key)
      if (body === undefined && finer === level) void this.askPart(gl, tile, { part, level })
      if (!body) continue
      this.parts.delete(key)
      this.parts.set(key, body)
      return body
    }
    return null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Lets go what is long out of sight.
  tidy(gl: WebGL2RenderingContext, inSight: { tiles: number; parts: number }): void {
    for (const [key, tile] of this.tiles) {
      if (this.tiles.size <= inSight.tiles + SPARE_TILES) break
      if (!tile) continue
      drop(gl, tile)
      gl.deleteTexture(tile.light)
      this.tiles.delete(key)
    }
    for (const [key, body] of this.parts) {
      if (this.parts.size <= inSight.parts + SPARE_PARTS) break
      if (!body) continue
      drop(gl, body)
      this.parts.delete(key)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask(gl: WebGL2RenderingContext, key: string, square: Square): Promise<void> {
    this.tiles.set(key, null)
    const made = await houseTiles.load({ square, ways: this.ways })
    if (this.tiles.get(key) !== null) return
    if (made) {
      const { across, base, parts } = made
      const light = pictureOf(gl, made.light)
      this.tiles.set(key, { ...bodyOf(gl, made), key, square, light, across, base, parts, since: performance.now() })
    } else setTimeout(() => this.tiles.delete(key), RETRY_MS)
    this.came('tile')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askPart(gl: WebGL2RenderingContext, tile: Ready, near: { part: number; level: number }): Promise<void> {
    if ([...this.parts.values()].filter((body) => body === null).length >= AT_ONCE) return
    const key = `${tile.key}/${near.part}/${near.level}`
    this.parts.set(key, null)
    const made = await houseTiles.loadPart({ square: tile.square, ways: this.ways }, near)
    if (this.parts.get(key) !== null) return
    if (made) this.parts.set(key, bodyOf(gl, made))
    else this.parts.delete(key)
    this.came('part')
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bodyOf(gl: WebGL2RenderingContext, { corners, order }: Mesh): Body {
  const body = gl.createVertexArray()
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  const [places = null, triangles = null] = buffers
  gl.bindVertexArray(body)
  gl.bindBuffer(gl.ARRAY_BUFFER, places)
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  const wide = WRITTEN.numbers * BYTES
  for (const [at, { size, type, isShare, from }] of [
    { size: 4, type: gl.SHORT, isShare: false, from: 0 },
    { size: 4, type: gl.BYTE, isShare: true, from: 8 },
    { size: 2, type: gl.SHORT, isShare: false, from: 12 },
  ].entries()) {
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, type, isShare, wide, from)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return { body, buffers, count: order.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pictureOf(gl: WebGL2RenderingContext, light: Uint8Array): WebGLTexture {
  const picture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, picture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LIGHT.px, LIGHT.px, 0, gl.RGBA, gl.UNSIGNED_BYTE, light)
  gl.generateMipmap(gl.TEXTURE_2D)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  return picture
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drop(gl: WebGL2RenderingContext, { body, buffers }: Body): void {
  gl.deleteVertexArray(body)
  for (const buffer of buffers) gl.deleteBuffer(buffer)
}
