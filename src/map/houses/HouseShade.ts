import type { CustomLayerInterface, CustomTerrainRenderInput, Map as Canvas } from 'maplibre-gl'
import { Program } from '@/map/gl/Program'
import { HEAD } from '@/map/gl/shaderHead'
import type { Part } from '@/map/houses/mesh/MeshPile'
import { FOOT } from '@/map/houses/shade/footShade'
import { sharpen } from '@/map/style/sharpness'
import { ageOf } from './houseBody'
import { COMING, SHADE } from './houseShaders'
import type { HouseStock, Ready } from './HouseStock'
import { feetIn, tileShift } from './houseView'

const SHADED_S = { alone: 0.45, first: 0.9 }

const STEP_MS = 45

const LINE = { metres: 0.4, px: 0.7 }

const SOFT = { metres: 1.5, px: 2.5 }

const FOOT_VERTEX = `${HEAD}
${COMING}
uniform vec3 u_sun;
uniform vec3 u_part;
uniform float u_across;
uniform vec3 u_reach;
uniform float u_tall;
layout(location = 0) in vec2 a_place;
layout(location = 1) in vec4 a_wall;
layout(location = 2) in vec2 a_middle;
out vec2 v_place;
out float v_off;
out float v_wide;
out float v_there;
const float INSIDE = 0.6;
void main() {
  float high = a_wall.w * u_tall * ${FOOT.highest.toFixed(1)};
  float away = max(0.0, -dot(a_wall.xy, normalize(u_sun.xy)));
  v_wide = max(u_reach.y, min(1.4 + 0.22 * high, 5.0) * (0.75 + 0.85 * away) * u_reach.z);
  v_off = a_wall.z > 0.5 ? v_wide : -INSIDE;
  v_place = 0.5 + a_place * PLACE + a_wall.xy * v_off / u_across;
  v_there = smoothstep(0.0, 0.45, ageAt(0.5 + a_middle * PLACE));
  vec2 place = u_part.xy + v_place * u_part.z;
  gl_Position = vec4(2.0 * place.x - 1.0, 1.0 - 2.0 * place.y, max(-1.0, v_off / v_wide), 1.0);
}`

const FOOT_FRAGMENT = `${HEAD}
${SHADE}
uniform vec3 u_reach;
in vec2 v_place;
in float v_off;
in float v_wide;
in float v_there;
out vec4 color;
void main() {
  if (min(v_place.x, v_place.y) < 0.0 || max(v_place.x, v_place.y) >= 1.0) discard;
  float off = max(0.0, v_off);
  float left = max(0.0, 1.0 - off / v_wide);
  float shade = left * (u_foot.x * exp(-off / u_reach.x) + (u_foot.y + u_foot.z) * left);
  color = vec4(0.0, 0.0, 0.0, max(0.0, v_there * shade + grain()));
}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HouseShade implements CustomLayerInterface {
  readonly id = 'house-shade'
  readonly type = 'custom'
  terrainTileRevision = 0
  private readonly map: Canvas
  private readonly stock: HouseStock
  private readonly lightFor: (tile: Ready) => Record<string, number | number[]>
  private program: Program | null = null
  private isShown = false
  private wide = 1
  private gone = new Set<Part>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, stock: HouseStock, lightFor: HouseShade['lightFor']) {
    this.map = map
    this.stock = stock
    this.lightFor = lightFor
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(_map: Canvas, gl: WebGL2RenderingContext): void {
    this.program ??= new Program(gl, FOOT_VERTEX, FOOT_FRAGMENT)
    this.terrainTileRevision++
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(): void {}

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  isReady(again: () => void): boolean {
    return !!this.program?.isReady(again)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  forget(): void {
    this.program = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(isShown: boolean): void {
    if (isShown === this.isShown) return
    this.isShown = isShown
    this.terrainTileRevision++
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tune(wide: number): void {
    this.wide = wide
    this.terrainTileRevision++
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  leaveOut(gone: Set<Part>): void {
    if (gone.size === this.gone.size && gone.isSubsetOf(this.gone)) return
    this.gone = gone
    this.terrainTileRevision++
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  renderToTerrainTile(gl: WebGL2RenderingContext, { tileID, width }: CustomTerrainRenderInput): void {
    sharpen(gl)
    const { program } = this
    if (!program || !this.isShown) return
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.clearDepth(1)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    for (const tile of this.stock.all.filter(({ since }) => since !== null)) {
      const at = tileShift(tile.square, tileID.canonical)
      const parts = feetIn(tile, at, this.wide, this.gone)
      if (!parts.length) continue
      const perPx = tile.across / at.size / width
      program.use({
        ...this.lightFor(tile),
        u_part: [at.x, at.y, at.size],
        u_across: tile.across,
        u_reach: [Math.max(LINE.metres, LINE.px * perPx), Math.max(SOFT.metres, SOFT.px * perPx), this.wide],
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
  settle(tile: Ready, isFirst: boolean): void {
    const age = ageOf(tile)
    if (tile.shadedAt >= (isFirst ? SHADED_S.first : SHADED_S.alone)) return
    if (this.map.isMoving() && (age - tile.shadedAt) * 1000 < STEP_MS) return
    tile.shadedAt = age
    this.redrawUnder(tile)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private redrawUnder(tile: Ready): void {
    const { terrain, painter } = this.map
    for (const ground of terrain.tileManager.getRenderableTiles()) {
      const at = tileShift(tile.square, ground.tileID.canonical)
      if (feetIn(tile, at, this.wide, this.gone).length) ground.releaseRTT(painter)
    }
    this.map.triggerRepaint()
  }
}
