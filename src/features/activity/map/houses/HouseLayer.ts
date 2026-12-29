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
import { houseInks } from './houseInks'
import { FOOT_FRAGMENT, FOOT_VERTEX, HOUSE_FRAGMENT, HOUSE_VERTEX } from './houseShaders'
import { seenOf } from './houseView'
import { sharpen } from '@/features/activity/map/groundSharpness'
import type { MapTheme } from '@/features/activity/map/mapStyle'
import { Program } from './Program'

// Further away than this the houses would be dust.
const FROM_ZOOM = 13.6
// From so many px for each metre on, a house has rounded corners, and then ever finer ones.
const FINER = [0.55, 1.7, 5]
// The seconds until everything of a tile has settled, and how long the wave from the middle takes over one.
const SETTLED_S = 1.4
const WAVE_S = 1.1
// The longest that houses wait for the ground under them.
const WAITS_MS = 1500
// The shade at the foot of a wall: a thin line where they touch, and a soft end. Never narrower than so many px of the
// ground, or it would flicker from far.
const LINE = { metres: 0.4, px: 0.7 }
const SOFT = { metres: 1.5, px: 2.5 }
// Metres that the shade reaches at most.
const REACH = 9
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
// The houses, and the shade along the line where they stand on the ground.
export class HouseLayer implements CustomLayerInterface {
  readonly id = 'houses'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  // The shade at their feet, on the ground and the roads: the library draws a layer either on the ground or standing up.
  readonly shade = {
    id: 'house-shade',
    type: 'custom' as const,
    terrainTileRevision: 0,
    render: (): void => undefined,
    renderToTerrainTile: (gl: WebGL2RenderingContext, input: CustomTerrainRenderInput): void =>
      this.drawShade(gl, input),
  }
  theme: MapTheme = 'dark'
  readonly stock = new HouseStock(() => this.map.triggerRepaint())
  private readonly map: Canvas
  private isNear = false
  private programs: { house: Program; foot: Program } | null = null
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
      foot: new Program(gl, FOOT_VERTEX, FOOT_FRAGMENT),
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
    if (this.stock.take(gl)) this.redrawGround()
    const tiles = this.inSight()
    const ink = MAP_INK[this.theme]
    let parts = 0
    for (const tile of tiles) {
      const { mainMatrix } = getProjectionData({ tileID: { wrap: 0, canonical: tile.square } })
      const drawn = this.drawnOf(tile, mainMatrix)
      parts += drawn.length
      this.programs.house.use({
        ...this.lightFor(tile),
        u_matrix: new Float32Array(mainMatrix),
        u_base: tile.base,
        u_inks: houseInks(this.theme, this.map.getZoom()),
        u_ground: rgb(ink.ground),
      })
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
  // For one tile of the map, which may be larger or smaller than ours. Where the shade of two houses meets, only that of
  // the nearer wall counts: the first round finds out which it is, the second one draws it.
  private drawShade(gl: WebGL2RenderingContext, { tileID, width }: CustomTerrainRenderInput): void {
    sharpen(gl)
    const { z, x, y } = tileID.canonical
    const { programs } = this
    if (!programs || !this.isNear) return
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.clearDepth(1)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    for (const tile of this.stock.all.filter(({ since }) => since !== null)) {
      const size = 2 ** (z - tile.square.z)
      const at = { x: tile.square.x * size - x, y: tile.square.y * size - y, size }
      const parts = feetIn(tile, at)
      if (!parts.length) continue
      const perPx = tile.across / size / width
      programs.foot.use({
        ...this.lightFor(tile),
        u_part: [at.x, at.y, size],
        u_across: tile.across,
        u_reach: [Math.max(LINE.metres, LINE.px * perPx), Math.max(SOFT.metres, SOFT.px * perPx), 0],
      })
      gl.bindVertexArray(tile.foot.body)
      for (const isDrawn of [false, true]) {
        gl.colorMask(isDrawn, isDrawn, isDrawn, isDrawn)
        gl.depthMask(!isDrawn)
        gl.depthFunc(isDrawn ? gl.EQUAL : gl.LESS)
        for (const { first, count } of parts)
          gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * Uint32Array.BYTES_PER_ELEMENT)
      }
    }
    gl.bindVertexArray(null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private lightFor(tile: Ready): Record<string, number | number[]> {
    const { sky, key, foot } = MAP_LIGHT[this.theme]
    const { wave } = this
    // only what comes with the first houses comes as a wave
    const isFirst = !!wave && (tile.since ?? 0) - wave.at < 1000 * WAVE_S
    const from = isFirst ? [wave.x - tile.square.x, wave.y - tile.square.y, WAVE_S] : [0, 0, 0]
    return { u_sun: TO_SUN, u_sky: sky, u_key: key, u_foot: foot, u_age: ageOf(tile), u_wave: from }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The tiles in sight that are ready.
  private inSight(): Ready[] {
    const { ways } = MAP_ZOOM
    const wanted = this.map
      .coveringTiles({ tileSize: 512, minzoom: ways, maxzoom: ways, roundZoom: true })
      .map(({ canonical: { z, x, y } }) => ({ z, x, y }))
      .filter(({ z }) => z === ways)
    const ready = wanted.flatMap((square) => this.stock.tile(square) ?? []).filter((tile) => this.isShown(tile))
    if (ready.length && !this.wave) {
      const { x, y } = MercatorCoordinate.fromLngLat(this.map.getCenter())
      this.wave = { x: x * 2 ** ways, y: y * 2 ** ways, at: performance.now() }
    }
    return ready
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The parts of a tile on the screen, each as fine as it is near. The nearest first, so that what they hide costs nothing.
  private drawnOf(tile: Ready, matrix: ArrayLike<number>): Drawn[] {
    const screen = { across: tile.across, width: this.map.getCanvas().clientWidth }
    return tile.parts
      .flatMap((part): Drawn[] => {
        const { isSeen, far, perMetre } = seenOf(matrix, part, screen)
        if (!isSeen) return []
        const body = this.stock.part(tile, part.part, FINER.filter((from) => perMetre >= from).length)
        return [
          body ? { body, first: 0, count: body.count, far } : { body: tile, first: part.first, count: part.count, far },
        ]
      })
      .toSorted((a, b) => a.far - b.far)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Houses come once the ground under them is there, and not onto one that is still blurred.
  private isShown(tile: Ready): boolean {
    if (tile.since !== null) return true
    const waited = performance.now() - tile.cameAt
    if (waited < WAITS_MS && !this.map.areTilesLoaded()) {
      setTimeout(() => this.map.triggerRepaint(), WAITS_MS - waited)
      return false
    }
    tile.since = performance.now()
    this.redrawGround()
    return true
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private redrawGround(): void {
    this.shade.terrainTileRevision++
    this.map.triggerRepaint()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The parts of a tile whose shade falls on one tile of the ground, of which `at` says where ours begins and how large it is.
function feetIn({ parts, foot, across }: Ready, at: { x: number; y: number; size: number }): Ready['foot']['parts'] {
  const reach = REACH / across
  const isIn = (from: number, to: number, start: number): boolean =>
    start + (to + reach) * at.size > 0 && start + (from - reach) * at.size < 1
  return foot.parts.filter((_, i) => {
    const box = parts[i]?.box
    return !!box && isIn(box.west, box.east, at.x) && isIn(box.north, box.south, at.y)
  })
}

// In seconds since the tile was there.
const ageOf = ({ since }: Ready): number => (reducedMotion() ? SETTLED_S : (performance.now() - (since ?? 0)) / 1000)

const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
