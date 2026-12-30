import type { ExpressionSpecification, GeoJSONSource, Map as Canvas } from 'maplibre-gl'
import { MAP_DIM, MAP_INK } from '@/config/map'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { type Area, blocksOf } from '@/page/map/offline/area'
import { restOf, shapeOf } from '@/page/map/offline/blockShape'
import type { Square } from '@/page/map/square'

const OURS = 'areas'

// The one that somebody asked to see, what is on the phone, what is on its way, and what was chosen.
type Shown = Record<'shown' | 'whole' | 'begun' | 'next', Area[]>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without the fog: all that is not on the phone is dimmed, a place that was chosen only a little, and what is there is clear.
export class AreaDim {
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
    const { ink, rest, chosen } = MAP_DIM[theme]
    this.drawn = ''
    this.canvas.addSource(OURS, { type: 'geojson', data: collectionOf(null) })
    this.canvas.addLayer(
      {
        id: 'area-dim',
        type: 'fill',
        source: OURS,
        paint: {
          'fill-color': ink,
          'fill-opacity': ['match', ['get', 'kind'], 'rest', rest, ['begun', 'next'], chosen, 0],
        },
      },
      before,
    )
    this.canvas.addLayer(
      {
        id: 'area-edge',
        type: 'line',
        source: OURS,
        filter: ['!=', ['get', 'kind'], 'rest'],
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
  // Null for nothing over the land. What is there already is cut out of the others.
  show(areas: Shown | null): void {
    const drawn = JSON.stringify(areas && Object.values(areas).map((some) => some.map(({ id }) => id)))
    const source = this.canvas.getSource<GeoJSONSource>(OURS)
    if (drawn === this.drawn || !source) return
    this.drawn = drawn
    if (!areas) return void source.setData(collectionOf(null))
    const { shown, whole, begun, next } = areas
    const taken = new Set<string>()
    const free = (some: Area[]): Square[] =>
      some.flatMap(blocksOf).filter(({ x, y }) => !taken.has(`${x}/${y}`) && taken.add(`${x}/${y}`))
    void source.setData(collectionOf({ shown: free(shown), whole: free(whole), begun: free(begun), next: free(next) }))
  }
}

const SEEN: ExpressionSpecification = ['match', ['get', 'kind'], ['next', 'shown'], 0.9, 'begun', 0.6, 0.4]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function collectionOf(blocks: Record<keyof Shown, Square[]> | null): GeoJSON.FeatureCollection {
  const feature = (kind: string, geometry: GeoJSON.MultiPolygon): GeoJSON.Feature => ({
    type: 'Feature',
    properties: { kind },
    geometry,
  })
  const features = Object.entries(blocks ?? {}).map(([kind, some]) => feature(kind, shapeOf(some)))
  const rest = blocks ? [feature('rest', restOf(Object.values(blocks).flat()))] : []
  return { type: 'FeatureCollection', features: [...rest, ...features] }
}
