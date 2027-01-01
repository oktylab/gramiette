import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { HOUSE_LOOK } from '@/frontend/config/houses/houseLook'
import { MAP_HILLS, MAP_INK, MAP_LIGHT, MAP_ZOOM, type MapTheme } from '@/frontend/config/map/map'
import { MAP_FINE, type MapFine } from '@/frontend/config/map/mapFine'
import { MAP_CAMERA } from '@/frontend/config/map/mapCamera'
import { eyeOf } from '@/frontend/services/map/camera/mapEye'
import { MapProgram } from '@/frontend/services/map/canvas/MapProgram'
import type { HousePart } from '@/frontend/utils/houses/HousePile'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { rgb } from '@/frontend/utils/map/mapColour'
import { ageOf, drawHouses, type MapHouseDrawn, type MapHouseShown } from './mapHouseBody'
import { MapHouseShade } from './MapHouseShade'
import { MAP_HOUSE_FRAGMENT, MAP_HOUSE_VERTEX } from './mapHouses.shader'
import { MapHouseStock, type MapHouseReady } from './MapHouseStock'
import { houseInks, raisedBox, seenOf, toSun } from '@/frontend/utils/houses/houseView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapHouseLayer implements CustomLayerInterface {
  readonly id: string
  readonly type: 'custom'
  readonly renderingMode: '3d'
  theme: MapTheme = 'dark'
  private fine: MapFine = storageValues.fineMap.get()
  readonly stock = new MapHouseStock(() => this.map.triggerRepaint())
  readonly shade: MapHouseShade
  private readonly map: Canvas
  private program: MapProgram | null = null
  private wave: { x: number; y: number; at: number } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.id = 'houses'
    this.type = 'custom'
    this.renderingMode = '3d'
    this.map = map
    this.shade = new MapHouseShade(map, this.stock, (tile) => this.lightFor(tile))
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
    this.program ??= new MapProgram(gl, MAP_HOUSE_VERTEX, MAP_HOUSE_FRAGMENT)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, { getProjectionData }: CustomRenderMethodInput): void {
    const isNear = this.map.getZoom() >= this.fine.houseFrom
    const isReady = !!this.program?.isReady(this.again) && this.shade.isReady(this.again)
    this.shade.show(isNear && isReady)
    if (!this.program || !isNear || !isReady) return
    this.stock.take(gl)
    const tiles = this.inSight()
    const ink = MAP_INK[this.theme]
    const inks = houseInks(this.theme, this.map.getZoom(), this.fine)
    const gone = new Set<HousePart>()
    const shown = tiles.map((tile): MapHouseShown => {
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
    drawHouses(gl, this.program, shown)
    this.shade.leaveOut(gone)
    this.stock.tidy(gl, { tiles: tiles.length, parts: shown.reduce((all, { drawn }) => all + drawn.length, 0) })
    for (const tile of tiles) this.shade.settle(tile, this.isFirst(tile))
    if (tiles.some((tile) => ageOf(tile) < HOUSE_LOOK.settledS)) this.map.triggerRepaint()
  }

  private readonly again = (): void => this.map.triggerRepaint()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private lightFor(tile: MapHouseReady): Record<string, number | readonly number[]> {
    const { sky, key, foot } = MAP_LIGHT[this.theme]
    const { fine } = this
    const [sun, wrap, edge] = key
    const { wave } = this
    const from =
      wave && this.isFirst(tile) ? [wave.x - tile.square.x, wave.y - tile.square.y, HOUSE_LOOK.waveS] : [0, 0, 0]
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
  private get relief(): number {
    return this.fine.relief / MAP_HILLS.raised
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isFirst({ since }: MapHouseReady): boolean {
    return !!this.wave && (since ?? 0) - this.wave.at < 1000 * HOUSE_LOOK.waveS
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get tilePx(): number {
    return MAP_CAMERA.tilePx * Math.min(1, 2 ** (this.map.getZoom() - HOUSE_LOOK.leastZoom))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private inSight(): MapHouseReady[] {
    const { ways } = MAP_ZOOM
    const wanted = this.map
      .coveringTiles({ tileSize: this.tilePx, minzoom: ways, maxzoom: ways, roundZoom: true })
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
  private drawnOf(tile: MapHouseReady, matrix: ArrayLike<number>, gone: Set<HousePart>): MapHouseDrawn[] {
    const screen = { across: tile.across, width: this.map.getCanvas().clientWidth }
    const { fine, relief } = this
    const tall = Math.max(relief, fine.houseHeight / 100)
    const most = fine.houseFar < MAP_FINE.houseFar.max ? (eyeOf(this.map) * fine.houseFar) / 100 : Infinity
    return tile.parts
      .flatMap((part): MapHouseDrawn[] => {
        const { isSeen, far, perMetre } = seenOf(matrix, raisedBox(part, relief, tall), screen)
        if (isSeen && far > most) gone.add(part)
        if (!isSeen || far > most) return []
        const level = HOUSE_LOOK.finerPxPerMetre.filter((from) => (perMetre * fine.houseDetail) / 100 >= from).length
        const body = this.stock.part(tile, part.part, level, far)
        return [
          body ? { body, first: 0, count: body.count, far } : { body: tile, first: part.first, count: part.count, far },
        ]
      })
      .toSorted((a, b) => a.far - b.far)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isShown(tile: MapHouseReady): boolean {
    if (tile.since !== null) return true
    const waited = performance.now() - tile.cameAt
    if (waited < HOUSE_LOOK.waitsMs && !this.map.areTilesLoaded()) {
      setTimeout(() => this.map.triggerRepaint(), HOUSE_LOOK.waitsMs - waited)
      return false
    }
    tile.since = performance.now()
    return true
  }
}
