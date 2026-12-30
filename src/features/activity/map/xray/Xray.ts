import { type CustomRenderMethodInput, type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { metresPerPx } from '@/features/activity/map/way/beforeTheEye'
import { FILLED_M } from '@/features/activity/map/way/lines/wayLines'
import type { MapFine } from '@/config/mapFine'
import { fineMap } from '@/page/map/fineMap'
import { reducedMotion } from '@/page/app/look/LessMotion'
import type { Place } from '@/rules/activity/distance'
import { DepthCopy } from './DepthCopy'
import { DepthProbe } from './DepthProbe'
import { NOWHERE, type Open, panesOf, type Spot } from './panesOf'
import { placesOf } from './placesOf'
import { WindowPicture } from './WindowPicture'

// Something hides a place when it still does so much above its ground: neither a kerb nor a bump of the ground opens anything.
const ABOVE = { metres: 2.5, px: 2 }
// Half of the shortest piece of the way, in px, that is told apart.
const CRUMB_PX = 10
// From above nothing hides anything.
const LEAST_LEAN = 15
const OPENS_MS = 260
// Metres that something has to be nearer than the way to stand before it.
const GAP_M = 2

interface Hidden {
  /** by whatever stands there, and by a hill */
  any: ReadonlySet<Place>
  hill: ReadonlySet<Place>
}

interface Frame {
  values: { u_screen: number[]; u_lens: number[]; u_gap: number; u_glass: number[] }
  spots: Spot[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stands before the way becomes glass: a house, or a hill. The graphics chip says which places of the way are hidden, and
// there a window opens, softly. The layers that draw the ground, the houses and the way ask here what is seen through.
export class Xray {
  // Null while nothing is seen through.
  frame: Frame | null = null
  private readonly map: Canvas
  fine: MapFine = fineMap.get()
  private rows: Place[][] = []
  private hidden: Hidden = { any: new Set(), hill: new Set() }
  private readonly open = new Map<Place, Open>()
  private chip: { hill: DepthCopy; scene: DepthCopy; window: WindowPicture; probe: DepthProbe } | null = null
  // The map moved while an answer was on its way.
  private isLate = false
  private last = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
    map.on('webglcontextlost', () => {
      this.chip = null
      this.frame = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The places from now on, those of one line in a row.
  watch(rows: Place[][]): void {
    this.rows = rows
    const all = new Set(rows.flat())
    for (const place of this.open.keys()) if (!all.has(place)) this.open.delete(place)
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start(gl: WebGL2RenderingContext): void {
    this.chip ??= {
      hill: new DepthCopy(gl),
      scene: new DepthCopy(gl),
      window: new WindowPicture(gl),
      probe: new DepthProbe(gl),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A flat map has nothing to see through.
  stop(): void {
    this.open.clear()
    this.hidden = { any: new Set(), hill: new Set() }
    this.frame = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // When only the ground is drawn yet: where the windows are in this picture.
  begin(gl: WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    this.frame = null
    this.moveOn()
    const { chip } = this
    if (!chip || (!this.open.size && !this.isCurious) || !chip.hill.take() || !this.open.size) return
    const { mainMatrix } = input.defaultProjectionData
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl
    const { glassReach, glassSoft } = this.fine
    const reach = (glassReach * width) / this.map.getCanvas().clientWidth
    const { panes, spots } = panesOf(this.rows, this.open, {
      width,
      height,
      room: reach,
      pointsOf: (places) => this.onScreen(places, mainMatrix, 0),
    })
    if (!panes.length) return
    const values = this.valuesOf(gl, input)
    chip.window.draw(panes, { ...values, u_reach: [reach * (1 - glassSoft / 100), reach, 0] })
    this.frame = { values, spots }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  valuesOf(gl: WebGL2RenderingContext, { nearZ, farZ }: CustomRenderMethodInput): Frame['values'] {
    return {
      u_screen: [gl.drawingBufferWidth, gl.drawingBufferHeight, 0],
      u_lens: [nearZ, farZ, rangeOf(gl)],
      u_gap: GAP_M / this.perPx,
      u_glass: [1 - this.fine.houseGlass / 100, this.fine.hillGlass / 100, 0],
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For the shaders that know `XRAY`.
  get pictures(): Record<'u_window' | 'u_way' | 'u_hill', WebGLTexture> | null {
    const { chip } = this
    return chip && { u_window: chip.window.open, u_way: chip.window.way, u_hill: chip.hill.picture }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The places whose windows are open, for whoever has to know what is near them.
  get openPlaces(): Place[] {
    return [...this.open.keys()]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // How far away everything is that is drawn by now.
  depth(): WebGLTexture | null {
    return this.chip?.scene.take() ? this.chip.scene.picture : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Something may be hidden, and no answer is on its way.
  get isCurious(): boolean {
    return !!this.rows.length && !this.chip?.probe.isBusy && this.map.getPitch() >= LEAST_LEAN
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // When all is drawn: which places are hidden now.
  look(gl: WebGL2RenderingContext, input: CustomRenderMethodInput, depth: WebGLTexture | null): void {
    const { chip, rows } = this
    if (this.map.getPitch() < LEAST_LEAN) this.note({ any: new Set(), hill: new Set() })
    this.isLate = !!chip?.probe.isBusy
    if (!chip || !depth || !this.isCurious) return
    const { mainMatrix } = input.defaultProjectionData
    const places = rows.flat().slice(0, DepthProbe.most)
    const above = Math.max(ABOVE.metres, ABOVE.px * this.perPx)
    const over = Math.max(2, Math.round((CRUMB_PX * this.perPx) / FILLED_M))
    const points = this.onScreen(places, mainMatrix, above)
    const depths = { u_depth: depth, u_hill: chip.hill.picture }
    chip.probe.ask(points, { range: rangeOf(gl), ...depths }, (behind) => {
      this.note({ any: placesOf(rows, behind.any, over), hill: placesOf(rows, behind.hill, over) })
      if (this.isLate) this.map.triggerRepaint()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private note(hidden: Hidden): void {
    if (isSame(hidden.any, this.hidden.any) && isSame(hidden.hill, this.hidden.hill)) return
    this.hidden = hidden
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Each window a little further open, or closed.
  private moveOn(): void {
    const now = performance.now()
    const step = reducedMotion() ? 1 : Math.min(0.34, (now - this.last) / OPENS_MS)
    this.last = now
    const { any, hill } = this.hidden
    for (const place of any) if (!this.open.has(place)) this.open.set(place, { all: 0, hill: 0 })
    const towards = (now: number, isOpen: boolean): number => Math.min(1, Math.max(0, now + (isOpen ? step : -step)))
    let isMoving = false
    for (const [place, open] of this.open) {
      const next = { all: towards(open.all, any.has(place)), hill: towards(open.hill, hill.has(place)) }
      if (next.all || any.has(place)) this.open.set(place, next)
      else this.open.delete(place)
      isMoving ||= next.all !== open.all || next.hill !== open.hill
    }
    if (isMoving) this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // metres
  private get perPx(): number {
    const { lat, lng: lon } = this.map.getCenter()
    return metresPerPx(this.map, { lat, lon })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Three numbers for each place, so many metres above its ground: from -1 to 1 over the screen and into it.
  private onScreen(places: Place[], matrix: ArrayLike<number>, above: number): Float32Array {
    const points = new Float32Array(3 * places.length)
    for (const [i, place] of places.entries()) {
      const height = (this.map.queryTerrainElevation([place.lon, place.lat]) ?? 0) + above
      const { x, y, z } = MercatorCoordinate.fromLngLat([place.lon, place.lat], height)
      const row = (at: number): number =>
        (matrix[at] ?? 0) * x + (matrix[at + 4] ?? 0) * y + (matrix[at + 8] ?? 0) * z + (matrix[at + 12] ?? 0)
      const w = row(3)
      // beside the eye or behind it
      points.set(w > 0 ? [row(0) / w, row(1) / w, row(2) / w] : [NOWHERE, NOWHERE, 0], 3 * i)
    }
    return points
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The library keeps the farthest depths for itself.
function rangeOf(gl: WebGL2RenderingContext): number {
  const range: unknown = gl.getParameter(gl.DEPTH_RANGE)
  return range instanceof Float32Array ? (range[1] ?? 1) : 1
}

const isSame = (one: ReadonlySet<Place>, other: ReadonlySet<Place>): boolean =>
  one.size === other.size && one.isSubsetOf(other)
