import { type Map as Canvas, Marker } from 'maplibre-gl'
import type { Area } from '@/page/map/offline/area'
import { FADES_MS } from './AreaPins.const'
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

interface Standing extends AreaPin {
  marker: Marker
  /** it fades, and is taken away after that */
  going: ReturnType<typeof setTimeout> | null
}

// px between a pin and the middle of the name it stands on
const OVER_NAME = 11

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A box over each place that is missing, for a button. It stands on its place, whatever the map does under a finger.
export class AreaPins {
  private readonly canvas: Canvas
  private readonly told: (pins: AreaPin[]) => void
  private readonly all = new Map<string, Standing>()
  private said = ''
  private pins: AreaPin[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, told: (pins: AreaPin[]) => void) {
    this.canvas = canvas
    this.told = told
  }

  readonly now = (): AreaPin[] => this.pins

  readonly has = (id: string): boolean => this.all.get(id)?.going === null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(areas: Area[], towns: Town[], written: string[]): void {
    const ids = new Set(areas.map(({ id }) => id))
    for (const [id, pin] of this.all) if (!ids.has(id)) this.fade(pin)
    for (const area of areas) {
      const town = towns.find(({ lat, lon }) => lat === area.lat && lon === area.lon)?.name ?? null
      this.stand({ area, town, written })
    }
    this.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    for (const { marker, going } of this.all.values()) {
      if (going) clearTimeout(going)
      marker.remove()
    }
    this.all.clear()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private stand(pin: Omit<AreaPin, 'box'>): void {
    const { area, town } = pin
    const known = this.all.get(area.id)
    const { box, marker } = known ?? this.newOne()
    if (known?.going) clearTimeout(known.going)
    box.classList.remove('is-going')
    marker.setOffset([0, town === null ? 0 : -OVER_NAME]).setLngLat([area.lon, area.lat])
    if (!known) marker.addTo(this.canvas)
    this.all.set(area.id, { ...pin, box, marker, going: null })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private fade(pin: Standing): void {
    if (pin.going) return
    pin.box.classList.add('is-going')
    pin.going = setTimeout(() => {
      pin.marker.remove()
      this.all.delete(pin.area.id)
      this.tell()
    }, FADES_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(): void {
    const pins = [...this.all.values()].map(({ area, box, town, written }) => ({ area, box, town, written }))
    const said = JSON.stringify(pins.map(({ area: { id, lat, lon }, town, written }) => [id, lat, lon, town, written]))
    if (said === this.said) return
    this.said = said
    this.pins = pins
    this.told(pins)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private newOne(): { box: HTMLElement; marker: Marker } {
    const box = document.createElement('div')
    return { box, marker: new Marker({ element: box, anchor: 'bottom', opacityWhenCovered: '1' }) }
  }
}
