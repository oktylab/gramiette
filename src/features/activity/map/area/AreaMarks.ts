import { type ExpressionSpecification, type GeoJSONSource, type Map as Canvas, Marker } from 'maplibre-gl'
import { MAP_INK } from '@/config/map'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { type Area, areaAround, blocksOf, isInArea } from '@/page/map/offline/area'
import { shapeOf } from '@/page/map/offline/blockShape'
import { type OfflineMap, offlineMaps } from '@/page/map/offline/OfflineMaps'
import { shownArea } from '@/page/map/offline/shownArea'
import type { Square } from '@/page/map/square'

// From here on a square is large enough to be chosen.
const FROM_ZOOM = 7.5
const OURS = 'areas'
// The one under the middle keeps its box while the map moves, whichever square that is.
const NEXT = 'next'

// A place to download, or one that is on its way, and the box that floats over it on the map.
export interface AreaMark {
  key: string
  area: Area
  box: HTMLElement
}

type Drawn = 'shown' | 'kept' | 'begun' | 'next'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What of the map is on the phone and what is not: one shape around all that is, and a box over the middle of each that is missing. The one
// that is not begun yet lies under the middle of the map, wherever that is moved.
export class AreaMarks {
  private readonly canvas: Canvas
  private readonly told: (marks: AreaMark[]) => void
  private readonly markers = new Map<string, { mark: AreaMark; marker: Marker }>()
  private readonly unlisten: (() => void)[]
  private drawn = ''
  private isMoving = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, told: (marks: AreaMark[]) => void) {
    this.canvas = canvas
    this.told = told
    this.unlisten = [offlineMaps, shownArea].map(({ subscribe }) => subscribe(this.update))
    canvas.on('move', this.update)
    for (const name of ['movestart', 'moveend'] as const) canvas.on(name, this.lift)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Into a new style, under the names.
  draw(theme: MapTheme, before: string | undefined): void {
    const ink = MAP_INK[theme]
    this.canvas.addSource(OURS, { type: 'geojson', data: collectionOf({ shown: [], kept: [], begun: [], next: [] }) })
    this.canvas.addLayer(
      {
        id: 'area-next',
        type: 'fill',
        source: OURS,
        filter: ['!=', ['get', 'kind'], 'kept'],
        paint: fillOf(ink.words),
      },
      before,
    )
    this.canvas.addLayer(
      {
        id: 'area-edge',
        type: 'line',
        source: OURS,
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': ink.words,
          'line-width': ['match', ['get', 'kind'], ['next', 'shown'], 2, 1.2],
          // somebody who is close enough to see the houses is in it, and needs no edge
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, SEEN, 13, 0],
        },
      },
      before,
    )
    this.drawn = ''
    this.update()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    for (const stop of this.unlisten) stop()
    this.canvas.off('move', this.update)
    for (const name of ['movestart', 'moveend'] as const) this.canvas.off(name, this.lift)
    for (const { marker } of this.markers.values()) marker.remove()
    this.markers.clear()
  }

  // The pin stands up while the map goes, and comes down on the place where it stops.
  private readonly lift = ({ type }: { type: string }): void => {
    this.isMoving = type === 'movestart'
    this.canvas.getContainer().classList.toggle('is-going-by', this.isMoving)
    this.update()
  }

  private readonly update = (): void => {
    const { lng: lon, lat } = this.canvas.getCenter().wrap()
    const middle = { lat, lon }
    const isNear = this.canvas.getZoom() >= FROM_ZOOM
    const { maps } = offlineMaps.now()
    const begun = isNear ? maps.filter(({ isWhole }) => !isWhole) : []
    const isNew = isNear && !offlineMaps.has(middle) && !begun.some((area) => isInArea(area, middle))
    const next = isNew ? [areaAround(middle)] : []
    // somebody who is close sees the one they are in, and not its middle
    const over = begun.map((area) => (isInArea(area, middle) ? { ...area, ...middle } : area))
    this.mark(new Map([...over.map((area) => [area.id, area] as const), ...next.map((area) => [NEXT, area] as const)]))
    this.outline(maps, next)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private mark(areas: Map<string, Area>): void {
    const before = this.shown()
    for (const [key, { marker }] of this.markers) {
      if (areas.has(key)) continue
      marker.remove()
      this.markers.delete(key)
    }
    for (const [key, area] of areas) {
      const { mark, marker } = this.markers.get(key) ?? this.markerOf(key, area)
      marker.setLngLat([area.lon, area.lat])
      this.markers.set(key, { marker, mark: this.isSame(mark.area, area) ? mark : { ...mark, area } })
    }
    if (this.shown() !== before) this.told([...this.markers.values()].map(({ mark }) => mark))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private shown(): string {
    return [...this.markers].map(([key, { mark }]) => [key, mark.area.id, mark.area.lat, mark.area.lon].join()).join()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // While the map moves only another square counts, and once it stands also the very place, which has a name.
  private isSame(a: Area, b: Area): boolean {
    return a.id === b.id && (this.isMoving || (a.lat === b.lat && a.lon === b.lon))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private markerOf(key: string, area: Area): { mark: AreaMark; marker: Marker } {
    const box = document.createElement('div')
    const marker = new Marker({ element: box, anchor: 'bottom', opacityWhenCovered: '1' })
    marker.setLngLat([area.lon, area.lat]).addTo(this.canvas)
    return { mark: { key, area, box }, marker }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What is there already is cut out of the others.
  private outline(maps: OfflineMap[], next: Area[]): void {
    const asked = shownArea.now()
    const now = [
      ...maps.map(({ id, isWhole }) => id + String(isWhole)),
      'next',
      ...next.map(({ id }) => id),
      asked?.id,
    ].join()
    const source = this.canvas.getSource<GeoJSONSource>(OURS)
    if (now === this.drawn || !source) return
    this.drawn = now
    const taken = new Set<string>()
    const free = (areas: Area[]): Square[] =>
      areas.flatMap(blocksOf).filter(({ x, y }) => !taken.has(`${x}/${y}`) && taken.add(`${x}/${y}`))
    const shown = free(asked ? [asked] : [])
    const kept = free(maps.filter(({ isWhole }) => isWhole))
    const begun = free(maps.filter(({ isWhole }) => !isWhole))
    void source.setData(collectionOf({ shown, kept, begun, next: free(next) }))
  }
}

const SEEN: ExpressionSpecification = ['match', ['get', 'kind'], ['next', 'shown'], 0.9, 'begun', 0.6, 0.4]
const fillOf = (color: string): { 'fill-color': string; 'fill-opacity': number } => ({
  'fill-color': color,
  'fill-opacity': 0.07,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function collectionOf(blocks: Record<Drawn, Square[]>): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: Object.entries(blocks).map(([kind, some]) => ({
      type: 'Feature',
      properties: { kind },
      geometry: shapeOf(some),
    })),
  }
}
