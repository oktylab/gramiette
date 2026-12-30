import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { MAP_INK, MAP_LIGHT, MAP_ZOOM } from '@/config/map'
import { HILLS } from '@/config/map'
import { MAP_FINE, type MapFine } from '@/config/mapFine'
import { fineMap } from '@/page/map/fineMap'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import type { Part } from '@/page/map/houseMesh'
import { eyeOf } from '@/features/activity/map/eyeOf'
import { drawGlass, drawHouses, type Drawn, type ShownTile } from './drawHouses'
import { ageOf, SETTLED_S } from './houseAge'
import { HouseStock, type Ready } from './HouseStock'
import { houseInks } from './houseInks'
import { HouseShade } from './HouseShade'
import { HOUSE_FRAGMENT, HOUSE_VERTEX } from './houseShaders'
import { rgb } from './rgb'
import { seenOf } from './houseView'
import { Program } from './Program'
import type { Xray } from '@/features/activity/map/xray/Xray'

// From so many px for each metre on, a house has rounded corners, and then ever finer ones.
const FINER = [0.55, 1.7, 5]
// How long the wave from the middle takes over a tile.
const WAVE_S = 1.1
// The longest that houses wait for the ground under them.
const WAITS_MS = 1500
const DEGREE = Math.PI / 180

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses, standing up. The shade at their feet is a layer of its own.
export class HouseLayer implements CustomLayerInterface {
  readonly id = 'houses'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  theme: MapTheme = 'dark'
  private fine: MapFine = fineMap.get()
  readonly stock = new HouseStock(() => this.map.triggerRepaint())
  readonly shade: HouseShade
  private readonly map: Canvas
  private readonly xray: Xray
  // As it was drawn last, for what is seen through.
  private shown: ShownTile[] = []
  private program: Program | null = null
  // Where the first houses came from: the middle of the screen, in tiles.
  private wave: { x: number; y: number; at: number } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, xray: Xray) {
    this.map = map
    this.xray = xray
    this.shade = new HouseShade(map, this.stock, (tile) => this.lightFor(tile))
    map.on('webglcontextlost', () => {
      this.program = null
      this.shade.forget()
      this.stock.forget()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tune(fine: MapFine): void {
    this.fine = fine
    this.shade.tune(fine.shadeWidth / 100)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(_map: Canvas, gl: WebGL2RenderingContext): void {
    this.program ??= new Program(gl, HOUSE_VERTEX, HOUSE_FRAGMENT)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, { getProjectionData }: CustomRenderMethodInput): void {
    const isNear = this.map.getZoom() >= this.fine.houseFrom
    this.shade.show(isNear)
    this.shown = []
    if (!this.program || !isNear) return
    this.stock.take(gl)
    const tiles = this.inSight()
    const ink = MAP_INK[this.theme]
    const inks = houseInks(this.theme, this.map.getZoom(), this.fine)
    const gone = new Set<Part>()
    this.shown = tiles.map((tile) => {
      const { mainMatrix } = getProjectionData({ tileID: { wrap: 0, canonical: tile.square } })
      const values = {
        ...this.lightFor(tile),
        u_matrix: new Float32Array(mainMatrix),
        u_base: tile.base,
        u_relief: this.relief,
        u_inks: inks,
        u_ground: rgb(ink.ground),
      }
      return { values, drawn: this.drawnOf(tile, mainMatrix, gone) }
    })
    drawHouses(gl, this.program, this.shown, this.xray)
    this.shade.leaveOut(gone)
    this.stock.tidy(gl, { tiles: tiles.length, parts: this.shown.reduce((all, { drawn }) => all + drawn.length, 0) })
    for (const tile of tiles) this.shade.settle(tile, this.isFirst(tile))
    if (tiles.some((tile) => ageOf(tile) < SETTLED_S)) this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Those that stand before the way, seen through.
  renderGlass(gl: WebGL2RenderingContext): void {
    if (this.program) drawGlass(gl, this.program, this.shown, this.xray)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private lightFor(tile: Ready): Record<string, number | number[]> {
    const { sky, key, foot } = MAP_LIGHT[this.theme]
    const { fine } = this
    const [sun, wrap, edge] = key
    const { wave } = this
    const from = wave && this.isFirst(tile) ? [wave.x - tile.square.x, wave.y - tile.square.y, WAVE_S] : [0, 0, 0]
    return {
      u_sun: toSun(fine),
      u_sky: sky,
      u_key: [(sun * fine.sunPower) / 100, wrap, (edge * fine.edgeLight) / 100],
      u_foot: foot.map((dark) => (dark * fine.wallShade) / 100),
      u_tall: fine.houseHeight / 100,
      u_age: ageOf(tile),
      u_wave: from,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The heights in a mesh are raised already as the hills usually are.
  private get relief(): number {
    return this.fine.relief / HILLS.raised
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Only what comes with the first houses comes as a wave.
  private isFirst({ since }: Ready): boolean {
    return !!this.wave && (since ?? 0) - this.wave.at < 1000 * WAVE_S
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
  // The parts of a tile on the screen, each as fine as it is near; `gone` gets the ones that are too far away. The nearest first, so that what they hide costs nothing.
  private drawnOf(tile: Ready, matrix: ArrayLike<number>, gone: Set<Part>): Drawn[] {
    const screen = { across: tile.across, width: this.map.getCanvas().clientWidth }
    const { fine, relief } = this
    const tall = Math.max(relief, fine.houseHeight / 100)
    const most = fine.houseFar < MAP_FINE.houseFar.max ? (eyeOf(this.map) * fine.houseFar) / 100 : Infinity
    return tile.parts
      .flatMap((part): Drawn[] => {
        const { isSeen, far, perMetre, spot } = seenOf(matrix, raisedBox(part, relief, tall), screen)
        if (isSeen && far > most) gone.add(part)
        if (!isSeen || far > most) return []
        const level = FINER.filter((from) => (perMetre * fine.houseDetail) / 100 >= from).length
        const body = this.stock.part(tile, part.part, level, far)
        return [
          body
            ? { body, first: 0, count: body.count, far, spot }
            : { body: tile, first: part.first, count: part.count, far, spot },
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
    return true
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toSun({ sunFrom, sunHeight }: MapFine): number[] {
  const [from, down] = [sunFrom * DEGREE, (90 - sunHeight) * DEGREE]
  return [Math.sin(from) * Math.sin(down), -Math.cos(from) * Math.sin(down), Math.cos(down)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The box around a part, as high as its hills and its houses are drawn.
function raisedBox({ box, ...part }: Part, relief: number, tall: number): Part {
  const low = box.low * relief
  return { ...part, box: { ...box, low, high: low + (box.high - box.low) * tall } }
}
