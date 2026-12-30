import type { GeoJSONSource, Map as Canvas } from 'maplibre-gl'
import type { Mark } from '@/map/mapView'

const ID = 'our-words'

const ROOMS = { dot: 6, words: 34 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class KeptFree {
  private readonly map: Canvas
  private marks: Mark[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
    map.on('style.load', () => {
      map.addSource(ID, { type: 'geojson', data: this.data })
      for (const [kind, room] of Object.entries(ROOMS))
        map.addLayer({
          id: `${ID}-${kind}`,
          type: 'symbol',
          source: ID,
          filter: ['==', ['get', 'kind'], kind],
          layout: {
            'text-field': ['get', 'text'],
            'text-font': ['Hanken'],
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
  show(marks: Mark[]): void {
    if (marks === this.marks) return
    this.marks = marks
    void this.map.getSource<GeoJSONSource>(ID)?.setData(this.data)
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
