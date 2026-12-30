import type { CustomLayerInterface, CustomTerrainRenderInput, Map as Canvas } from 'maplibre-gl'
import { sharpen } from '@/features/activity/map/style/groundSharpness'
import type { Part } from '@/page/map/houseMesh'
import type { Square } from '@/page/map/square'
import { ageOf } from './houseAge'
import type { HouseStock, Ready } from './HouseStock'
import { FOOT_FRAGMENT, FOOT_VERTEX } from './houseShaders'
import { Program } from './Program'

// The seconds until the shade of a tile is all there: for one that comes alone, and with the first ones.
const SHADED_S = { alone: 0.45, first: 0.9 }
// While the map moves only every third picture or so paints the ground anew, which costs more than all the houses. With
// steps much longer than that the shade jumps.
const STEP_MS = 45
// The shade at the foot of a wall: a thin line where they touch, and a soft end. Never narrower than so many px of the
// ground, or it would flicker from far.
const LINE = { metres: 0.4, px: 0.7 }
const SOFT = { metres: 1.5, px: 2.5 }
// Metres that the shade reaches at most.
const REACH = 9

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The shade at the feet of the houses, on the ground and the roads: the library draws a layer either there or standing up.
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
  // the parts whose houses are too far away to be drawn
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
  render(): void {
    // it lies on the ground only
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  isReady(again: () => void): boolean {
    return !!this.program?.isReady(again)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What was on the chip is gone with it.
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
  // The light changed, or how wide the shade is: all of the ground is painted anew.
  tune(wide: number): void {
    this.wide = wide
    this.terrainTileRevision++
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Houses that are not drawn throw no shade.
  leaveOut(gone: Set<Part>): void {
    if (gone.size === this.gone.size && gone.isSubsetOf(this.gone)) return
    this.gone = gone
    this.terrainTileRevision++
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For one tile of the map, which may be larger or smaller than ours. Where the shade of two houses meets, only that of
  // the nearer wall counts: the first round finds out which it is, the second one draws it.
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
      const at = placeIn(tile.square, tileID.canonical)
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
  // At the end of a picture, for each tile in sight: paints the ground under it anew as long as its shade changes.
  settle(tile: Ready, isFirst: boolean): void {
    const age = ageOf(tile)
    if (tile.shadedAt >= (isFirst ? SHADED_S.first : SHADED_S.alone)) return
    if (this.map.isMoving() && (age - tile.shadedAt) * 1000 < STEP_MS) return
    tile.shadedAt = age
    this.redrawUnder(tile)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Only the pictures of the ground that the shade of its houses falls on.
  private redrawUnder(tile: Ready): void {
    const { terrain, painter } = this.map
    for (const ground of terrain.tileManager.getRenderableTiles()) {
      const at = placeIn(tile.square, ground.tileID.canonical)
      if (feetIn(tile, at, this.wide, this.gone).length) ground.releaseRTT(painter)
    }
    this.map.triggerRepaint()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where a tile of houses begins inside one of the ground, which may be larger or smaller, and how large it is there.
function placeIn(square: Square, { z, x, y }: Square): { x: number; y: number; size: number } {
  const size = 2 ** (z - square.z)
  return { x: square.x * size - x, y: square.y * size - y, size }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The parts of a tile whose shade falls on one tile of the ground, of which `at` says where ours begins and how large it is.
function feetIn(
  { parts, foot, across }: Ready,
  at: { x: number; y: number; size: number },
  wide: number,
  gone: Set<Part>,
): Ready['foot']['parts'] {
  const reach = (REACH * wide) / across
  const isIn = (from: number, to: number, start: number): boolean =>
    start + (to + reach) * at.size > 0 && start + (from - reach) * at.size < 1
  return foot.parts.filter((_, i) => {
    const part = parts[i]
    if (!part || gone.has(part)) return false
    const { box } = part
    return isIn(box.west, box.east, at.x) && isIn(box.north, box.south, at.y)
  })
}
