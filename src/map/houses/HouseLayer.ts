import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { HILLS, MAP_INK, MAP_LIGHT, MAP_ZOOM, type MapTheme } from '@/config/map'
import { MAP_FINE, type MapFine } from '@/config/mapFine'
import { eyeOf } from '@/map/camera/eye'
import { Program } from '@/map/gl/Program'
import { HEAD } from '@/map/gl/shaderHead'
import type { Part } from '@/map/houses/mesh/MeshPile'
import { TINTS } from '@/map/houses/mesh/tints'
import { WRITTEN } from '@/map/houses/mesh/written'
import { fineMap } from '@/page/atlas/choices'
import { rgb } from '@/rules/map/colour'
import { ageOf } from './houseBody'
import { HouseShade } from './HouseShade'
import { COMING, SHADE } from './houseShaders'
import { HouseStock, type Ready } from './HouseStock'
import { drawHouses, type Drawn, houseInks, raisedBox, seenOf, SETTLED_S, type ShownTile, toSun } from './houseView'

const FINER = [0.55, 1.7, 5]

const WAVE_S = 1.1

const WAITS_MS = 1500

const HOUSE_VERTEX = `${HEAD}
${COMING}
uniform mat4 u_matrix;
uniform float u_base;
uniform float u_relief;
uniform float u_tall;
uniform vec3 u_inks[${TINTS}];
layout(location = 0) in vec4 a_corner;
layout(location = 1) in vec4 a_facing;
layout(location = 2) in vec2 a_middle;
out vec2 v_place;
out float v_height;
out vec3 v_facing;
flat out vec3 v_ink;
out float v_there;
const float HEIGHT = ${WRITTEN.height};
void main() {
  vec2 place = 0.5 + a_corner.xy * PLACE;
  vec2 middle = 0.5 + a_middle * PLACE;
  float ground = (u_base + a_corner.w * HEIGHT) * u_relief;
  v_height = (a_corner.z - a_corner.w) * HEIGHT;
  v_height *= v_height > 0.0 ? u_tall : 1.0;
  int tint = int(a_facing.w * 127.0 + 0.5);
  v_ink = u_inks[tint];
  float age = ageAt(middle) - 0.12 * fract(float(tint) * 0.618);
  v_there = smoothstep(0.0, 0.45, age);
  float settled = age <= 0.0 ? 0.0 : 1.0 - exp(-10.0 * age) * (1.0 + 10.0 * age);
  place = middle + (place - middle) * mix(0.94, 1.0, settled);
  v_place = place;
  v_facing = a_facing.xyz;
  gl_Position = u_matrix * vec4(place * 8192.0, ground + v_height * (v_height > 0.0 ? mix(0.85, 1.0, settled) : 1.0), 1.0);
}`

const HOUSE_FRAGMENT = `${HEAD}
${SHADE}
uniform vec3 u_sun;
uniform vec3 u_sky;
uniform vec3 u_key;
uniform vec3 u_ground;
in vec2 v_place;
in float v_height;
in vec3 v_facing;
flat in vec3 v_ink;
in float v_there;
out vec4 color;
float lit(vec3 facing) {
  float wrap = u_key.y;
  float key = pow(max(0.0, (dot(facing, u_sun) + wrap) / (1.0 + wrap)), 1.0 + wrap);
  float back = max(0.0, -dot(facing.xy, u_sun.xy));
  return mix(u_sky.y, u_sky.x, 0.5 + 0.5 * facing.z) + u_key.x * key + u_sky.z * back;
}
void main() {
  if (min(v_place.x, v_place.y) < 0.0 || max(v_place.x, v_place.y) >= 1.0) discard;
  vec3 facing = normalize(v_facing);
  float height = max(0.0, v_height);
  float steep = 1.0 - facing.z;
  float tone = pow(lit(facing) / lit(vec3(0.0, 0.0, 1.0)), 1.0 / 2.2);
  float bend = facing.z * facing.z;
  float edge = 1.0 + u_key.z * 4.0 * bend * (1.0 - bend);
  float foot = 1.0 - steep * (u_foot.x * exp(-height / 0.35) + u_foot.y * exp(-height / 1.5) + u_foot.z * exp(-height / 7.0));
  color = vec4(mix(u_ground, v_ink * tone * edge * max(0.0, foot), v_there) + grain(), 1.0);
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HouseLayer implements CustomLayerInterface {
  readonly id = 'houses'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  theme: MapTheme = 'dark'
  private fine: MapFine = fineMap.get()
  readonly stock = new HouseStock(() => this.map.triggerRepaint())
  readonly shade: HouseShade
  private readonly map: Canvas
  private program: Program | null = null
  private wave: { x: number; y: number; at: number } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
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
    const isReady = !!this.program?.isReady(this.again) && this.shade.isReady(this.again)
    this.shade.show(isNear && isReady)
    if (!this.program || !isNear || !isReady) return
    this.stock.take(gl)
    const tiles = this.inSight()
    const ink = MAP_INK[this.theme]
    const inks = houseInks(this.theme, this.map.getZoom(), this.fine)
    const gone = new Set<Part>()
    const shown = tiles.map((tile): ShownTile => {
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
    if (tiles.some((tile) => ageOf(tile) < SETTLED_S)) this.map.triggerRepaint()
  }

  private readonly again = (): void => this.map.triggerRepaint()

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
  private get relief(): number {
    return this.fine.relief / HILLS.raised
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isFirst({ since }: Ready): boolean {
    return !!this.wave && (since ?? 0) - this.wave.at < 1000 * WAVE_S
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  private drawnOf(tile: Ready, matrix: ArrayLike<number>, gone: Set<Part>): Drawn[] {
    const screen = { across: tile.across, width: this.map.getCanvas().clientWidth }
    const { fine, relief } = this
    const tall = Math.max(relief, fine.houseHeight / 100)
    const most = fine.houseFar < MAP_FINE.houseFar.max ? (eyeOf(this.map) * fine.houseFar) / 100 : Infinity
    return tile.parts
      .flatMap((part): Drawn[] => {
        const { isSeen, far, perMetre } = seenOf(matrix, raisedBox(part, relief, tall), screen)
        if (isSeen && far > most) gone.add(part)
        if (!isSeen || far > most) return []
        const level = FINER.filter((from) => (perMetre * fine.houseDetail) / 100 >= from).length
        const body = this.stock.part(tile, part.part, level, far)
        return [
          body ? { body, first: 0, count: body.count, far } : { body: tile, first: part.first, count: part.count, far },
        ]
      })
      .toSorted((a, b) => a.far - b.far)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
