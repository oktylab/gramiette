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
// The map goes to its place again when one of these changed.
const KEEPS = ['track', 'at', 'heading', 'is3d'] as const

// What the map shows, all of it, each time.
export interface MapView extends Drawn {
  /** px that something else lies on */
  covered: { top: number; bottom: number; right: number }
  /** stays with the dot instead of showing the whole way */
  isLive: boolean
  /** houses and hills stand up, and the map leans */
  is3d: boolean
  hasNames: boolean
  /** degrees from north that are up */
  heading: number
}

// What a finger did to the map: nothing, turned or leaned it over, or moved it away from the dot.
type Hand = 'off' | 'turned' | 'away'

type Touched = { originalEvent?: Event }

setWorkerUrl('/map/worker.mjs')
addProtocol(KEPT, async ({ url }, { signal }) => ({ data: await tileStore.load(url.slice(KEPT.length + 3), signal) }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map under a way. It gets everything it shows at once and works out what changed.
export class WayMap {
  private readonly canvas: Canvas
  private readonly moved: (isMoved: boolean) => void
  private view: MapView
  private tiles: string[] | null = null
  private hand: Hand = 'off'
  private isHeld = false
  private isPlaced = false
  private readonly drawing: WayDrawing

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `moved`: somebody moved the map by hand, or it is back.
  constructor(container: HTMLElement, view: MapView, start: Place | null, moved: (isMoved: boolean) => void) {
    this.view = view
    this.moved = moved
    this.canvas = new Canvas({
      container,
      style: mapStyle(view, null),
      center: start ? pointOf(start) : [0, 25],
      zoom: start ? MAP_ZOOM.here : 1,
      attributionControl: false,
      pitch: leanOf(view),
      maxPitch: 70,
      fadeDuration: 0,
    })
    this.drawing = new WayDrawing(this.canvas, view)
    this.canvas.on('dragstart', this.drag)
    this.canvas.on('rotatestart', this.turn)
    this.canvas.on('pitchstart', this.turn)
    this.canvas.on('touchstart', this.hold)
    this.canvas.on('touchend', this.hold)
    this.canvas.on('touchcancel', this.hold)
    void this.loadTiles()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(view: MapView): void {
    const before = this.view
    this.view = view
    if (view.theme !== before.theme || view.is3d !== before.is3d || view.hasNames !== before.hasNames) this.restyle()
    this.drawing.show(view)
    // another line, or the map set another way: what a finger did before is over
    if ((view.track !== before.track && !view.isLive) || view.is3d !== before.is3d) this.setHand('off')
    const isPanel = view.covered.bottom !== before.covered.bottom || view.covered.right !== before.covered.right
    if (isPanel || !this.isPlaced || KEEPS.some((key) => view[key] !== before[key])) {
      this.place(isPanel ? PANEL_MS : MOVE_MS)
    }
  }

  // Back to the dot, or to the whole way.
  readonly comeBack = (): void => {
    this.setHand('off')
    this.place(MOVE_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    this.canvas.remove()
  }

  // Two fingers that turn the map also move it a little, and still want to stay with the dot.
  private readonly drag = ({ originalEvent }: Touched): void => {
    const isTwo = originalEvent instanceof TouchEvent && originalEvent.touches.length > 1
    if (!isTwo || !this.view.isLive) this.setHand('away')
    else if (this.hand === 'off') this.setHand('turned')
  }

  private readonly turn = ({ originalEvent }: Touched): void => {
    if (originalEvent && this.hand === 'off') this.setHand('turned')
  }

  // The map follows nobody while a finger is on it.
  private readonly hold = ({ originalEvent }: { originalEvent: TouchEvent }): void => {
    this.isHeld = originalEvent.touches.length > 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private setHand(hand: Hand): void {
    const was = this.hand
    this.hand = hand
    if ((was === 'off') !== (hand === 'off')) this.moved(hand !== 'off')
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
  // The whole way while nothing goes on, and the dot while it does. How a finger turned it stays.
  private place(ms: number): void {
    const { track, at, isLive, heading, covered } = this.view
    const duration = reducedMotion() || !this.isPlaced ? 0 : ms
    const padding: PaddingOptions = { ...covered, left: 0 }
    const isFree = this.hand === 'off'
    if (isLive) {
      if (!at || this.hand === 'away' || this.isHeld) return
      const zoom = this.isPlaced ? this.canvas.getZoom() : MAP_ZOOM.here
      this.isPlaced = true
      const turned = isFree && { pitch: leanOf(this.view), bearing: heading }
      this.canvas.easeTo({ center: pointOf(at), zoom, padding, duration, ...turned })
      return
    }
    const bounds = track && boundsOf(track)
    if (!bounds || !isFree) return
    this.isPlaced = true
    this.canvas.setPadding(padding)
    const north = { pitch: leanOf(this.view), bearing: 0 }
    this.canvas.fitBounds(bounds, { ...north, padding: EDGE, maxZoom: MAP_ZOOM.closest, duration })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private restyle(): void {
    this.canvas.setStyle(mapStyle(this.view, this.tiles), { diff: false })
  }
}

const leanOf = ({ is3d }: MapView): number => (is3d ? HILLS.tilt : 0)
const pointOf = ({ lat, lon }: Place): [number, number] & LngLatLike => [lon, lat]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tileListOf(answer: unknown): { tiles: string[] } {
  const tiles = typeof answer === 'object' && answer && 'tiles' in answer ? answer.tiles : null
  const known = Array.isArray(tiles) ? tiles.filter((tile) => typeof tile === 'string') : []
  if (!known.length) throw new Error('the map says no tiles')
  return { tiles: known }
}
