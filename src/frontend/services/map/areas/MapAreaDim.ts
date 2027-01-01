import type { GeoJSONSource, Map as Canvas } from 'maplibre-gl'
import { MAP_DIM, MAP_INK, type MapTheme } from '@/frontend/config/map/map'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import { addLayerOnce, addSourceOnce } from '@/frontend/services/map/style/mapAddOnce'
import { type MapArea, squaresOf } from '@/frontend/utils/map/mapArea'
import { areaFeatures, type MapAreaKind } from '@/frontend/utils/map/mapBlocks'
import { keyOf, type MapSquare } from '@/frontend/utils/map/mapSquare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapAreaDim {
  private readonly canvas: Canvas
  private drawn = ''
  private isThere = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas) {
    this.canvas = canvas
    canvas.on('webglcontextlost', () => {
      this.isThere = false
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(theme: MapTheme, before: string | undefined): void {
    const { words } = MAP_INK[theme]
    const { ink, rest, chosen } = MAP_DIM[theme]
    this.drawn = ''
    this.isThere = true
    addSourceOnce(this.canvas, MAP_STYLE.areas, { type: 'geojson', data: areaFeatures(null) })
    addLayerOnce(
      this.canvas,
      {
        id: 'area-dim',
        type: 'fill',
        source: MAP_STYLE.areas,
        paint: {
          'fill-color': ink,
          'fill-opacity': ['match', ['get', 'kind'], 'rest', rest, ['begun', 'next'], chosen, 0],
        },
      },
      before,
    )
    addLayerOnce(
      this.canvas,
      {
        id: 'area-edge',
        type: 'line',
        source: MAP_STYLE.areas,
        filter: ['!=', ['get', 'kind'], 'rest'],
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': words,
          'line-width': ['match', ['get', 'kind'], ['next', 'shown'], 2, 1.2],
          'line-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            ['match', ['get', 'kind'], ['next', 'shown'], 0.9, 'begun', 0.6, 0.4],
            13,
            0,
          ],
        },
      },
      before,
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(areas: Record<MapAreaKind, MapArea[]> | null): void {
    if (!this.isThere) return
    const drawn = JSON.stringify(areas && Object.values(areas).map((some) => some.map(({ id }) => id)))
    const source = this.canvas.getSource<GeoJSONSource>(MAP_STYLE.areas)
    if (drawn === this.drawn || !source) return
    this.drawn = drawn
    if (!areas) return void source.setData(areaFeatures(null))
    const { shown, whole, begun, next } = areas
    const taken = new Set<string>()
    const free = (some: MapArea[]): MapSquare[] =>
      some.flatMap(squaresOf).filter((block) => !taken.has(keyOf(block)) && taken.add(keyOf(block)))
    void source.setData(areaFeatures({ shown: free(shown), whole: free(whole), begun: free(begun), next: free(next) }))
  }
}
