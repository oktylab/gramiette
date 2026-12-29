import { addProtocol, type LngLatLike, Map as Canvas, type PaddingOptions, setWorkerUrl } from 'maplibre-gl'
import { HILLS, MAP_SOURCES, MAP_ZOOM } from '@/config/map'
import { reducedMotion } from '@/page/app/LessMotion'
import { tileStore } from '@/page/map/tileStore'
import type { Place } from '@/rules/activity/distance'
import { KEPT, mapStyle } from './mapStyle'
import { type Drawn, WayDrawing } from './WayDrawing'
import { boundsOf } from './wayLines'

const MOVE_MS = 700
const PANEL_MS = 380
const EDGE = 44

// What the map shows, all of it, each time.
export interface MapView extends Drawn {
  /** px that something else lies on */
  covered: { top: number; bottom: number; right: number }
  /** stays with the dot instead of showing the whole way */
  isLive: boolean
  /** leans over, for a route with hills */
  isTilted: boolean
}

setWorkerUrl('/map/worker.mjs')
addProtocol(KEPT, async ({ url }, { signal }) => ({ data: await tileStore.load(url.slice(KEPT.length + 3), signal) }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map under a way. It gets everything it shows at once and works out what changed.
export class WayMap {
  private readonly canvas: Canvas
  private readonly moved: (isAway: boolean) => void
  private view: MapView
  private tiles: string[] | null = null
  private isAway = false
  private isPlaced = false
  private readonly drawing: WayDrawing

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `moved`: the person moved the map away from the dot, or it is back.
  constructor(container: HTMLElement, view: MapView, start: Place | null, moved: (isAway: boolean) => void) {
    this.view = view
    this.moved = moved
    this.canvas = new Canvas({
      container,
      style: mapStyle(view.theme, null),
      center: start ? pointOf(start) : [0, 25],
      zoom: start ? MAP_ZOOM.here : 1,
      attributionControl: false,
      maxPitch: 70,
      fadeDuration: 0,
      // north stays up while recording, or nobody finds the way back
      dragRotate: !view.isLive,
      pitchWithRotate: true,
    })
    if (view.isLive) this.canvas.touchZoomRotate.disableRotation()
    this.drawing = new WayDrawing(this.canvas, view)
    this.canvas.on('dragstart', this.leave)
    void this.loadTiles()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(view: MapView): void {
    const before = this.view
    this.view = view
    if (view.theme !== before.theme) this.restyle()
    this.drawing.show(view)
    const isSame = view.track === before.track && view.at === before.at
    const isPanel = view.covered.bottom !== before.covered.bottom || view.covered.right !== before.covered.right
    if (!isSame || isPanel || !this.isPlaced) this.place(isPanel ? PANEL_MS : MOVE_MS)
  }

  // Back to the dot.
  readonly comeBack = (): void => {
    this.isAway = false
    this.moved(false)
    this.place(MOVE_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    this.canvas.remove()
  }

  private readonly leave = (): void => {
    if (!this.view.isLive || this.isAway) return
    this.isAway = true
    this.moved(true)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Without a network and without a known map the way is drawn on plain ground.
  private async loadTiles(): Promise<void> {
    try {
      const { tiles } = tileListOf(await tileStore.newest(MAP_SOURCES.ways))
      this.tiles = tiles
      this.restyle()
    } catch {
      this.tiles = null
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The whole way while nothing goes on, and the dot while it does.
  private place(ms: number): void {
    const { track, at, isLive, isTilted, covered } = this.view
    const duration = reducedMotion() || !this.isPlaced ? 0 : ms
    const padding: PaddingOptions = { ...covered, left: 0 }
    if (isLive) {
      if (!at || this.isAway) return
      const zoom = this.isPlaced ? this.canvas.getZoom() : MAP_ZOOM.here
      this.isPlaced = true
      this.canvas.easeTo({ center: pointOf(at), zoom, padding, duration })
      return
    }
    const bounds = track && boundsOf(track)
    if (!bounds) return
    this.isPlaced = true
    this.canvas.setPadding(padding)
    const lean = { pitch: isTilted ? HILLS.tilt : 0, bearing: isTilted ? -20 : 0 }
    this.canvas.fitBounds(bounds, { ...lean, padding: EDGE, maxZoom: MAP_ZOOM.closest, duration })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private restyle(): void {
    this.canvas.setStyle(mapStyle(this.view.theme, this.tiles), { diff: false })
  }
}

const pointOf = ({ lat, lon }: Place): [number, number] & LngLatLike => [lon, lat]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tileListOf(answer: unknown): { tiles: string[] } {
  const tiles = typeof answer === 'object' && answer && 'tiles' in answer ? answer.tiles : null
  const known = Array.isArray(tiles) ? tiles.filter((tile) => typeof tile === 'string') : []
  if (!known.length) throw new Error('the map says no tiles')
  return { tiles: known }
}
