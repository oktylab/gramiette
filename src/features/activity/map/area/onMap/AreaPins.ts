import { type Map as Canvas, Marker } from 'maplibre-gl'
import type { Area } from '@/page/map/offline/area'
import type { Town } from './townsOn'

// A place to download, or one that is on its way, and the box that floats over it on the map.
export interface AreaPin {
  area: Area
  box: HTMLElement
  /** the town it stands on; without one it has to find out its name */
  town: string | null
  /** names that the map shows already */
  written: string[]
}

// px between a pin and the middle of the name it stands on
const OVER_NAME = 11

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A box over each place that is missing, for a button. It stands on its place, whatever the map does under a finger.
export class AreaPins {
  private readonly canvas: Canvas
  private readonly told: (pins: AreaPin[]) => void
  private readonly all = new Map<string, { area: Area; box: HTMLElement; marker: Marker }>()
  private said = ''
  private pins: AreaPin[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, told: (pins: AreaPin[]) => void) {
    this.canvas = canvas
    this.told = told
  }

  readonly now = (): AreaPin[] => this.pins

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(areas: Area[], towns: Town[]): void {
    const ids = new Set(areas.map(({ id }) => id))
    for (const [id, { marker }] of this.all) {
      if (ids.has(id)) continue
      marker.remove()
      this.all.delete(id)
    }
    const townAt = ({ lat, lon }: Area): string | null =>
      towns.find((town) => town.lat === lat && town.lon === lon)?.name ?? null
    for (const area of areas) this.stand(area, townAt(area) === null ? 0 : OVER_NAME)
    const written = towns.map(({ name }) => name)
    const said = JSON.stringify([...areas.map(({ id, lat, lon }) => [id, lat, lon]), written])
    if (said === this.said) return
    this.said = said
    this.pins = [...this.all.values()].map(({ area, box }) => ({ area, box, town: townAt(area), written }))
    this.told(this.pins)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    for (const { marker } of this.all.values()) marker.remove()
    this.all.clear()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private stand(area: Area, high: number): void {
    const known = this.all.get(area.id)
    const { box, marker } = known ?? this.newOne()
    marker.setOffset([0, -high]).setLngLat([area.lon, area.lat])
    if (!known) marker.addTo(this.canvas)
    const isMoved = known?.area.lat !== area.lat || known.area.lon !== area.lon
    if (isMoved) this.all.set(area.id, { area, box, marker })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private newOne(): { box: HTMLElement; marker: Marker } {
    const box = document.createElement('div')
    return { box, marker: new Marker({ element: box, anchor: 'bottom', opacityWhenCovered: '1' }) }
  }
}
