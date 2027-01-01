import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { MAP_UNSURE } from '@/frontend/config/map/mapUnsure'
import type { MapGround } from '@/frontend/utils/map/mapGround'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FieldPicture {
  picture: WebGLTexture
  low: number
  span: number
  middle: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapFieldPictures {
  private readonly gl: WebGL2RenderingContext
  private readonly map: Canvas
  private readonly made = new Map<MapGround, FieldPicture>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext, map: Canvas) {
    this.gl = gl
    this.map = map
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  keep(grounds: MapGround[]): void {
    for (const [ground, { picture }] of this.made) {
      if (grounds.includes(ground)) continue
      this.gl.deleteTexture(picture)
      this.made.delete(ground)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  of(ground: MapGround): FieldPicture {
    const middle = this.highAt(ground.origin)
    const known = this.made.get(ground)
    if (known && Math.abs(known.middle - middle) < 1) return known
    const { gl } = this
    const { shadesOver, coarse } = MAP_UNSURE.picture
    const { values, wide, high, cell } = ground.field
    const picture = known?.picture ?? gl.createTexture()
    const { heights, low, span } = this.heightsOf(ground)
    const px = new Uint8Array(2 * wide * high)
    for (const [i, off] of values.entries()) {
      px[2 * i] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - off / cell / shadesOver)))
      const [x, y] = [Math.floor((i % wide) / coarse), Math.floor(i / wide / coarse)]
      px[2 * i + 1] = Math.round((255 * ((heights[y]?.[x] ?? low) - low)) / span)
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, picture)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, wide, high, 0, gl.RG, gl.UNSIGNED_BYTE, px)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    const made = { picture, low, span, middle }
    this.made.set(ground, made)
    return made
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private heightsOf({ origin, field: { wide, high, cell, left, top } }: MapGround): {
    heights: number[][]
    low: number
    span: number
  } {
    const { coarse } = MAP_UNSURE.picture
    const metre = this.metreAt(origin)
    const steps = (count: number): number[] =>
      Array.from({ length: Math.ceil(count / coarse) }, (_, i) => (i + 0.5) * coarse)
    const heights = steps(high).map((y) =>
      steps(wide).map((x) =>
        this.highAt({
          lat: origin.lat + (top + y * cell) * metre.lat,
          lon: origin.lon + (left + x * cell) * metre.lon,
        }),
      ),
    )
    const low = Math.min(...heights.flat())
    return { heights, low, span: Math.max(1, Math.max(...heights.flat()) - low) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private highAt({ lat, lon }: LinePlace): number {
    return this.map.queryTerrainElevation([lon, lat]) ?? 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private metreAt({ lat, lon }: LinePlace): LinePlace {
    const metre = MercatorCoordinate.fromLngLat([lon, lat]).meterInMercatorCoordinateUnits()
    return { lat: 360 * metre * Math.cos((lat * Math.PI) / 180), lon: 360 * metre }
  }
}
