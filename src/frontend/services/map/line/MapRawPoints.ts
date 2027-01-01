import type { Map as Canvas } from 'maplibre-gl'
import { MAP_CAMERA } from '@/frontend/config/map/mapCamera'
import { MAP_RAW } from '@/frontend/config/map/mapLine'
import { screenOf } from '@/frontend/services/map/camera/mapEye'
import type { RawPlace } from '@/shared/calculations/activity/line/fixes'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Look {
  colors: { satellites: string; networks: string }
  flat: number
  isBefore: (place: LinePlace) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapRawPoints {
  private places: readonly RawPlace[] = []
  private near: { zoom: number; places: RawPlace[] } | null = null
  private paths: { satellites: Path2D; networks: Path2D } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(places: readonly RawPlace[]): void {
    if (places === this.places) return
    Object.assign(this, { places, near: null, paths: null })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  move(): void {
    this.paths = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(pen: CanvasRenderingContext2D, map: Canvas, { colors, flat, isBefore }: Look): void {
    if (!this.places.length) return
    this.paths ??= this.pathsOn(map, flat, isBefore)
    pen.save()
    pen.globalAlpha *= MAP_RAW.alpha
    for (const source of ['satellites', 'networks'] as const) {
      pen.fillStyle = colors[source]
      pen.fill(this.paths[source])
    }
    pen.restore()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pathsOn(map: Canvas, flat: number, isBefore: Look['isBefore']): { satellites: Path2D; networks: Path2D } {
    const zoom = Math.round(map.getZoom() * 2) / 2
    if (this.near?.zoom !== zoom) this.near = { zoom, places: this.thinned(zoom) }
    const { clientWidth, clientHeight } = map.getCanvas()
    const { radiusPx } = MAP_RAW
    const paths = { satellites: new Path2D(), networks: new Path2D() }
    const onScreen = screenOf(map)
    for (const place of this.near.places.filter(isBefore)) {
      const { x, y } = onScreen(place)
      if (x < -radiusPx || y < -radiusPx || x > clientWidth + radiusPx || y > clientHeight + radiusPx) continue
      const path = place.isOfNetworks ? paths.networks : paths.satellites
      path.moveTo(x + radiusPx, y)
      path.ellipse(x, y, radiusPx, radiusPx * flat, 0, 0, 2 * Math.PI)
    }
    return paths
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private thinned(zoom: number): RawPlace[] {
    const { places } = this
    const wide = (MAP_RAW.apartPx * 360) / (MAP_CAMERA.tilePx * 2 ** zoom)
    const high = wide * Math.cos(((places[0]?.lat ?? 0) * Math.PI) / 180)
    const taken = new Set<string>()
    return places.filter(({ lat, lon, isOfNetworks }) => {
      const square = `${isOfNetworks} ${Math.round(lon / wide)} ${Math.round(lat / high)}`
      if (taken.has(square)) return false
      taken.add(square)
      return true
    })
  }
}
