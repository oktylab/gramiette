import type { ExpressionSpecification, GeoJSONSource, Map as Canvas } from 'maplibre-gl'
import { MAP_INK } from '@/config/map'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { type Area, blocksOf } from '@/page/map/offline/area'
import { shapeOf } from '@/page/map/offline/blockShape'
import type { Square } from '@/page/map/square'

const OURS = 'areas'

// The one that somebody asked to see, what is on the phone, what is on its way, and what was chosen.
export type Edged = Record<'shown' | 'whole' | 'begun' | 'next', Area[]>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Lines around the places: one shape around all that is on the phone, and each that is missing by itself.
export class AreaEdges {
  private readonly canvas: Canvas
  private drawn = ''

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas) {
    this.canvas = canvas
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Into a new style, under the names.
  draw(theme: MapTheme, before: string | undefined): void {
    const { words } = MAP_INK[theme]
    this.drawn = ''
    this.canvas.addSource(OURS, { type: 'geojson', data: collectionOf({ shown: [], whole: [], begun: [], next: [] }) })
    this.canvas.addLayer(
      {
        id: 'area-next',
        type: 'fill',
        source: OURS,
        filter: ['!=', ['get', 'kind'], 'whole'],
        paint: { 'fill-color': words, 'fill-opacity': 0.07 },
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
          'line-color': words,
          'line-width': ['match', ['get', 'kind'], ['next', 'shown'], 2, 1.2],
          // somebody who is close enough to see the houses is in it, and needs no edge
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, SEEN, 13, 0],
        },
      },
      before,
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What is there already is cut out of the others.
  show({ shown, whole, begun, next }: Edged): void {
    const drawn = [shown, whole, begun, next].map((areas) => areas.map(({ id }) => id).join()).join('/')
    const source = this.canvas.getSource<GeoJSONSource>(OURS)
    if (drawn === this.drawn || !source) return
    this.drawn = drawn
    const taken = new Set<string>()
    const free = (areas: Area[]): Square[] =>
      areas.flatMap(blocksOf).filter(({ x, y }) => !taken.has(`${x}/${y}`) && taken.add(`${x}/${y}`))
    void source.setData(collectionOf({ shown: free(shown), whole: free(whole), begun: free(begun), next: free(next) }))
  }
}

const SEEN: ExpressionSpecification = ['match', ['get', 'kind'], ['next', 'shown'], 0.9, 'begun', 0.6, 0.4]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function collectionOf(blocks: Record<keyof Edged, Square[]>): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: Object.entries(blocks).map(([kind, some]) => ({
      type: 'Feature',
      properties: { kind },
      geometry: shapeOf(some),
    })),
  }
}
