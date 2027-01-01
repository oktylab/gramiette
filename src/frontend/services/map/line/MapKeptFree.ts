import type { GeoJSONSource, Map as Canvas } from 'maplibre-gl'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import { addLayerOnce, addSourceOnce } from '@/frontend/services/map/style/mapAddOnce'
import type { MapMark } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapKeptFree {
  private readonly map: Canvas
  private marks: MapMark[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
    map.on('style.load', () => {
      addSourceOnce(map, MAP_STYLE.words, { type: 'geojson', data: this.data })
      for (const [kind, room] of Object.entries({ dot: 6, words: 34 }))
        addLayerOnce(map, {
          id: `${MAP_STYLE.words}-${kind}`,
          type: 'symbol',
          source: MAP_STYLE.words,
          filter: ['==', ['get', 'kind'], kind],
          layout: {
            'text-field': ['get', 'text'],
            'text-font': [MAP_STYLE.font],
            'text-size': 15,
            'text-padding': room,
            'text-allow-overlap': true,
          },
          paint: { 'text-opacity': 0 },
        })
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(marks: MapMark[]): void {
    if (marks === this.marks) return
    this.marks = marks
    void this.map.getSource<GeoJSONSource>(MAP_STYLE.words)?.setData(this.data)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get data(): GeoJSON.FeatureCollection {
    const features = this.marks.map(({ text, place }): GeoJSON.Feature => ({
      type: 'Feature',
      properties: text ? { kind: 'words', text } : { kind: 'dot', text: 'o' },
      geometry: { type: 'Point', coordinates: [place.lon, place.lat] },
    }))
    return { type: 'FeatureCollection', features }
  }
}
