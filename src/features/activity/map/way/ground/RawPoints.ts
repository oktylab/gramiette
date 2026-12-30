import type { Map as Canvas } from 'maplibre-gl'
import type { Place } from '@/rules/activity/distance'

// px: a point, and how near the next one may be
const DOT = 1.8
const APART = 4.5
const ALPHA = 0.7
// px of the whole world at zoom 0
const WORLD = 512

interface Look {
  color: string
  /** how much lower than wide it is on a map that leans */
  flat: number
  isBefore: (place: Place) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the phone said it was, under the line that was made of it. As many as can be told apart at this zoom.
export class RawPoints {
  private places: Place[] = []
  private near: { zoom: number; places: Place[] } | null = null
  private path: Path2D | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(places: Place[]): void {
    if (places === this.places) return
    Object.assign(this, { places, near: null, path: null })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The map moved under them.
  move(): void {
    this.path = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(pen: CanvasRenderingContext2D, map: Canvas, { color, flat, isBefore }: Look): void {
    if (!this.places.length) return
    this.path ??= this.pathOn(map, flat, isBefore)
    pen.save()
    pen.globalAlpha *= ALPHA
    pen.fillStyle = color
    pen.fill(this.path)
    pen.restore()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pathOn(map: Canvas, flat: number, isBefore: Look['isBefore']): Path2D {
    const zoom = Math.round(map.getZoom() * 2) / 2
    if (this.near?.zoom !== zoom) this.near = { zoom, places: apart(this.places, zoom) }
    const { clientWidth, clientHeight } = map.getCanvas()
    const path = new Path2D()
    for (const place of this.near.places.filter(isBefore)) {
      const { x, y } = map.project([place.lon, place.lat])
      if (x < -DOT || y < -DOT || x > clientWidth + DOT || y > clientHeight + DOT) continue
      path.moveTo(x + DOT, y)
      path.ellipse(x, y, DOT, DOT * flat, 0, 0, 2 * Math.PI)
    }
    return path
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One for each square of the ground, so that hours of a way are as quick to draw as minutes.
function apart(places: Place[], zoom: number): Place[] {
  const wide = (APART * 360) / (WORLD * 2 ** zoom)
  const high = wide * Math.cos(((places[0]?.lat ?? 0) * Math.PI) / 180)
  const taken = new Set<string>()
  return places.filter(({ lat, lon }) => {
    const square = `${Math.round(lon / wide)} ${Math.round(lat / high)}`
    if (taken.has(square)) return false
    taken.add(square)
    return true
  })
}
