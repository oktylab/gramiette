import type {
  CustomLayerInterface,
  CustomRenderMethodInput,
  CustomTerrainRenderInput,
  Map as Canvas,
} from 'maplibre-gl'
import { MAP_INK, MAP_ZOOM, SUN } from '@/config/map'
import { reducedMotion } from '@/page/app/LessMotion'
import { LIGHT } from '@/page/map/houseLight'
import { CORNER_BYTES } from '@/page/map/houseMesh'
import type { HouseTile } from '@/page/map/houses.worker'
import { houseTiles } from '@/page/map/houseTiles'
import type { Square } from '@/page/map/square'
import { GROUND_FRAGMENT, GROUND_VERTEX, HOUSE_FRAGMENT, HOUSE_VERTEX } from './houseShaders'
import type { MapTheme } from './mapStyle'
import { Program } from './Program'

// Further away than this the houses would be dust.
const FROM_ZOOM = 13.6
// How long new houses take to come out of the ground.
const RISE_MS = 450
// Tiles that stay ready although they are out of sight.
const SPARE = 6
const RETRY_MS = 4000
const DEGREE = Math.PI / 180
const TO_SUN = [
  Math.sin(SUN.from * DEGREE) * Math.sin(SUN.down * DEGREE),
  -Math.cos(SUN.from * DEGREE) * Math.sin(SUN.down * DEGREE),
  Math.cos(SUN.down * DEGREE),
]

interface Ready {
  square: Square
  body: WebGLVertexArrayObject
  buffers: WebGLBuffer[]
  light: WebGLTexture
  count: number
  across: number
  /** when it was there first */
  since: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses and the shade between them. Everything reads one light, so that ground, walls and roofs belong together.
export class HouseLayer implements CustomLayerInterface {
  readonly id = 'houses'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  // The shade they throw on the ground and the roads: the library draws a layer either on the ground or standing up.
  readonly shade = {
    id: 'house-shade',
    type: 'custom' as const,
    terrainTileRevision: 0,
    render: (): void => undefined,
    renderToTerrainTile: (gl: WebGL2RenderingContext, input: CustomTerrainRenderInput): void =>
      this.drawShade(gl, input),
  }
  theme: MapTheme = 'dark'
  // The address of the tiles with the houses.
  ways = ''
  private readonly map: Canvas
  private isNear = false
  private programs: { house: Program; ground: Program } | null = null
  // The ones asked for are null until they are there.
  private readonly tiles = new Map<string, Ready | null>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
    // all that was on the graphics chip is gone with it
    map.on('webglcontextlost', () => {
      this.programs = null
      this.tiles.clear()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(_map: Canvas, gl: WebGL2RenderingContext): void {
    this.programs ??= {
      house: new Program(gl, HOUSE_VERTEX, HOUSE_FRAGMENT),
      ground: new Program(gl, GROUND_VERTEX, GROUND_FRAGMENT),
    }
    this.shade.terrainTileRevision++
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, { getProjectionData }: CustomRenderMethodInput): void {
    const isNear = this.map.getZoom() >= FROM_ZOOM
    if (isNear !== this.isNear) this.redrawGround()
    this.isNear = isNear
    if (!this.programs || !isNear) return
    const seen = this.seen(gl)
    const ink = MAP_INK[this.theme]
    gl.disable(gl.BLEND)
    gl.enable(gl.CULL_FACE)
    gl.cullFace(gl.BACK)
    gl.frontFace(gl.CW)
    for (const tile of seen) {
      const { mainMatrix } = getProjectionData({ tileID: { wrap: 0, canonical: tile.square } })
      this.programs.house.use({
        u_matrix: new Float32Array(mainMatrix),
        u_grown: grown(tile),
        u_house: rgb(ink.house),
        u_ground: rgb(ink.ground),
        u_sun: TO_SUN,
        u_shadow: ink.shadow,
        u_across: tile.across,
      })
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tile.light)
      gl.bindVertexArray(tile.body)
      gl.drawElements(gl.TRIANGLES, tile.count, gl.UNSIGNED_INT, 0)
    }
    gl.bindVertexArray(null)
    if (seen.some((tile) => grown(tile) < 1)) this.redrawGround()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For one tile of the map, which may be larger or smaller than ours.
  private drawShade(gl: WebGL2RenderingContext, { tileID }: CustomTerrainRenderInput): void {
    const { z, x, y } = tileID.canonical
    for (const tile of this.tiles.values()) {
      if (!tile || !this.programs || !this.isNear) continue
      const size = 2 ** (z - tile.square.z)
      const part = [tile.square.x * size - x, tile.square.y * size - y, size]
      if (part.some((at, i) => i < 2 && (at >= 1 || at + size <= 0))) continue
      this.programs.ground.use({
        u_part: part,
        u_sun: TO_SUN,
        u_shadow: MAP_INK[this.theme].shadow,
        u_grown: grown(tile),
      })
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tile.light)
      gl.bindVertexArray(null)
      gl.disable(gl.CULL_FACE)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The tiles in sight that are ready. The others are asked for, and those long out of sight are let go.
  private seen(gl: WebGL2RenderingContext): Ready[] {
    const { ways } = MAP_ZOOM
    const wanted = this.map
      .coveringTiles({ tileSize: 512, minzoom: ways, maxzoom: ways })
      .map(({ canonical: { z, x, y } }) => ({ z, x, y }))
      .filter(({ z }) => z === ways)
    const ready = wanted.flatMap((square) => {
      const key = keyOf(square)
      const tile = this.tiles.get(key)
      if (tile === undefined) void this.ask(gl, square)
      if (!tile) return []
      // the last one used stands last
      this.tiles.delete(key)
      this.tiles.set(key, tile)
      return [tile]
    })
    for (const [key, tile] of this.tiles) {
      if (this.tiles.size <= wanted.length + SPARE) break
      if (!tile) continue
      drop(gl, tile)
      this.tiles.delete(key)
    }
    return ready
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask(gl: WebGL2RenderingContext, square: Square): Promise<void> {
    const key = keyOf(square)
    this.tiles.set(key, null)
    const tile = await houseTiles.load(square, this.ways)
    if (!this.tiles.has(key)) return
    if (tile) this.tiles.set(key, uploaded(gl, square, tile))
    else setTimeout(() => this.tiles.delete(key), RETRY_MS)
    this.redrawGround()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private redrawGround(): void {
    this.shade.terrainTileRevision++
    this.map.triggerRepaint()
  }
}

const keyOf = ({ x, y }: Square): string => `${x}/${y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function grown({ since }: Ready): number {
  if (reducedMotion()) return 1
  const left = 1 - Math.min(1, (performance.now() - since) / RISE_MS)
  return 1 - left ** 3
}

const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function uploaded(gl: WebGL2RenderingContext, square: Square, tile: HouseTile): Ready {
  const body = gl.createVertexArray()
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  const [corners = null, order = null] = buffers
  gl.bindVertexArray(body)
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.bufferData(gl.ARRAY_BUFFER, tile.corners, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, CORNER_BYTES, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 4, gl.BYTE, true, CORNER_BYTES, 16)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tile.order, gl.STATIC_DRAW)
  gl.bindVertexArray(null)

  const light = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, light)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LIGHT.px, LIGHT.px, 0, gl.RGBA, gl.UNSIGNED_BYTE, tile.light)
  gl.generateMipmap(gl.TEXTURE_2D)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  return { square, body, buffers, light, count: tile.order.length, across: tile.across, since: performance.now() }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drop(gl: WebGL2RenderingContext, { body, buffers, light }: Ready): void {
  gl.deleteVertexArray(body)
  for (const buffer of buffers) gl.deleteBuffer(buffer)
  gl.deleteTexture(light)
}
