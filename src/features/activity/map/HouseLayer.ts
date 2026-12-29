import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type CustomTerrainRenderInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { MAP_INK, MAP_LIGHT, MAP_ZOOM, SUN } from '@/config/map'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { type Body, HouseStock, type Ready } from './HouseStock'
import { GROUND_FRAGMENT, GROUND_VERTEX, HOUSE_FRAGMENT, HOUSE_VERTEX } from './houseShaders'
import { seenOf } from './houseView'
import type { MapTheme } from './mapStyle'
import { Program } from './Program'

// Further away than this the houses would be dust.
const FROM_ZOOM = 13.6
// From so many px for each metre on, a house has rounded corners, and then finely rounded ones.
const FINER = [0.55, 1.7]
// The seconds until everything of a tile has settled, and how long the wave from the middle takes over one.
const SETTLED_S = 1.4
const WAVE_S = 1.1
const DEGREE = Math.PI / 180
const TO_SUN = [
  Math.sin(SUN.from * DEGREE) * Math.sin(SUN.down * DEGREE),
  -Math.cos(SUN.from * DEGREE) * Math.sin(SUN.down * DEGREE),
  Math.cos(SUN.down * DEGREE),
]

interface Drawn {
  body: Body
  first: number
  count: number
  far: number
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
  readonly stock = new HouseStock((thing) => this.redraw(thing))
  private readonly map: Canvas
  private isNear = false
  private programs: { house: Program; ground: Program } | null = null
  // Where the first houses came from: the middle of the screen, in tiles.
  private wave: { x: number; y: number; at: number } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
    map.on('webglcontextlost', () => {
      this.programs = null
      this.stock.forget()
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
    gl.disable(gl.BLEND)
    gl.enable(gl.CULL_FACE)
    gl.cullFace(gl.BACK)
    gl.frontFace(gl.CW)
    gl.activeTexture(gl.TEXTURE0)
    const tiles = this.inSight(gl)
    const ink = MAP_INK[this.theme]
    let parts = 0
    for (const tile of tiles) {
      const { mainMatrix } = getProjectionData({ tileID: { wrap: 0, canonical: tile.square } })
      const drawn = this.drawnOf(gl, tile, mainMatrix)
      parts += drawn.length
      this.programs.house.use({
        ...this.lightFor(tile),
        u_matrix: new Float32Array(mainMatrix),
        u_base: tile.base,
        u_house: rgb(ink.house),
        u_ground: rgb(ink.ground),
        u_across: tile.across,
        u_near: drawn.some(({ body }) => body !== tile) ? 1 : 0,
      })
      gl.bindTexture(gl.TEXTURE_2D, tile.light)
      for (const { body, first, count } of drawn) {
        gl.bindVertexArray(body.body)
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * Uint32Array.BYTES_PER_ELEMENT)
      }
    }
    gl.bindVertexArray(null)
    this.stock.tidy(gl, { tiles: tiles.length, parts })
    if (tiles.some((tile) => ageOf(tile) < SETTLED_S)) this.redrawGround()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For one tile of the map, which may be larger or smaller than ours.
  private drawShade(gl: WebGL2RenderingContext, { tileID }: CustomTerrainRenderInput): void {
    const { z, x, y } = tileID.canonical
    if (!this.programs || !this.isNear) return
    for (const tile of this.stock.all) {
      const size = 2 ** (z - tile.square.z)
      const part = [tile.square.x * size - x, tile.square.y * size - y, size]
      if (part.some((at, i) => i < 2 && (at >= 1 || at + size <= 0))) continue
      this.programs.ground.use({ ...this.lightFor(tile), u_part: part })
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tile.light)
      gl.bindVertexArray(null)
      gl.disable(gl.CULL_FACE)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private lightFor(tile: Ready): Record<string, number | number[]> {
    const { sky, key, clay } = MAP_LIGHT[this.theme]
    const { wave } = this
    // only what comes with the first houses comes as a wave
    const isFirst = !!wave && tile.since - wave.at < 1000 * WAVE_S
    const from = isFirst ? [wave.x - tile.square.x, wave.y - tile.square.y, WAVE_S] : [0, 0, 0]
    return { u_sun: TO_SUN, u_sky: sky, u_key: key, u_clay: clay, u_age: ageOf(tile), u_wave: from }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The tiles in sight that are ready.
  private inSight(gl: WebGL2RenderingContext): Ready[] {
    const { ways } = MAP_ZOOM
    const wanted = this.map
      .coveringTiles({ tileSize: 512, minzoom: ways, maxzoom: ways })
      .map(({ canonical: { z, x, y } }) => ({ z, x, y }))
      .filter(({ z }) => z === ways)
    const ready = wanted.flatMap((square) => this.stock.tile(gl, square) ?? [])
    if (ready.length && !this.wave) {
      const { x, y } = MercatorCoordinate.fromLngLat(this.map.getCenter())
      this.wave = { x: x * 2 ** ways, y: y * 2 ** ways, at: performance.now() }
    }
    return ready
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The parts of a tile on the screen, each as fine as it is near. The nearest first, so that what they hide costs nothing.
  private drawnOf(gl: WebGL2RenderingContext, tile: Ready, matrix: ArrayLike<number>): Drawn[] {
    const screen = { across: tile.across, width: this.map.getCanvas().clientWidth }
    return tile.parts
      .flatMap((part): Drawn[] => {
        const { isSeen, far, perMetre } = seenOf(matrix, part, screen)
        if (!isSeen) return []
        const body = this.stock.part(gl, tile, part.part, FINER.filter((from) => perMetre >= from).length)
        return [
          body ? { body, first: 0, count: body.count, far } : { body: tile, first: part.first, count: part.count, far },
        ]
      })
      .toSorted((a, b) => a.far - b.far)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A part from near changes no shade, and drawing the ground anew is the dearest of all.
  private redraw(thing: 'tile' | 'part'): void {
    if (thing === 'tile') this.redrawGround()
    else this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private redrawGround(): void {
    this.shade.terrainTileRevision++
    this.map.triggerRepaint()
  }
}

// In seconds since the tile was there.
const ageOf = ({ since }: Ready): number => (reducedMotion() ? SETTLED_S : (performance.now() - since) / 1000)

const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
