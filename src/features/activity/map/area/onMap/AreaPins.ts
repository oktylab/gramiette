import { type Map as Canvas, Marker } from 'maplibre-gl'
import type { Area } from '@/page/map/offline/area'
import type { Place } from '@/rules/activity/distance'
import { FADES_MS } from './AreaPins.const'

// A place to download, or one that is on its way, and the box that floats over it on the map.
export interface AreaPin {
  key: string
  area: Area
  box: HTMLElement
}

export interface Pinned {
  area: Area
  /** where the pin stands, which need not be the middle of the area */
  at: Place
}

interface Standing extends AreaPin {
  marker: Marker
  /** it fades, and is taken away after that */
  going: ReturnType<typeof setTimeout> | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A box over each of these places, for a button. The one with the same key stays the same, whatever area it means now.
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(pinned: Map<string, Pinned>): void {
    for (const [key, pin] of this.all) if (!pinned.has(key)) this.fade(pin)
    for (const [key, one] of pinned) this.stand(key, one)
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
  private stand(key: string, { area, at }: Pinned): void {
    const known = this.all.get(key)
    const { box, marker } = known ?? this.newOne()
    if (known?.going) clearTimeout(known.going)
    box.classList.remove('is-going')
    marker.setLngLat([at.lon, at.lat])
    if (!known) marker.addTo(this.canvas)
    // while the map moves only another area is news, and once it stands also the very place, which has a name
    const isSame = known?.area.id === area.id && this.canvas.isMoving()
    this.all.set(key, { key, area: isSame ? known.area : area, box, marker, going: null })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private fade(pin: Standing): void {
    if (pin.going) return
    pin.box.classList.add('is-going')
    pin.going = setTimeout(() => {
      pin.marker.remove()
      this.all.delete(pin.key)
      this.tell()
    }, FADES_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(): void {
    const said = [...this.all.values()].map(({ key, area }) => [key, area.id, area.lat, area.lon].join()).join()
    if (said === this.said) return
    this.said = said
    this.pins = [...this.all.values()].map(({ key, area, box }) => ({ key, area, box }))
    this.told(this.pins)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private newOne(): { box: HTMLElement; marker: Marker } {
    const box = document.createElement('div')
    return { box, marker: new Marker({ element: box, anchor: 'bottom', opacityWhenCovered: '1' }) }
  }
}
