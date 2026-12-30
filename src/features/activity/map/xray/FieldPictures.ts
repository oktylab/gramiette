import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import type { Ground } from '@/features/activity/map/way/ground/groundOf'
import type { Place } from '@/rules/activity/distance'

// The shades of a px reach over so many points of the field, half of them inside.
const SHADES_OVER = 6
// How high the ground is, is asked for every so many of them.
const COARSE = 6

interface FieldPicture {
  picture: WebGLTexture
  /** metres of the lowest ground in it, and how much higher the highest is */
  low: number
  span: number
  middle: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each ground as a small picture of how far a place is from its edge and how high it lies, for as long as it is drawn.
export class FieldPictures {
  private readonly gl: WebGL2RenderingContext
  private readonly map: Canvas
  private readonly made = new Map<Ground, FieldPicture>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext, map: Canvas) {
    this.gl = gl
    this.map = map
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  keep(grounds: Ground[]): void {
    for (const [ground, { picture }] of this.made) {
      if (grounds.includes(ground)) continue
      this.gl.deleteTexture(picture)
      this.made.delete(ground)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  of(ground: Ground): FieldPicture {
    const middle = this.highAt(ground.origin)
    const known = this.made.get(ground)
    // finer hills came since
    if (known && Math.abs(known.middle - middle) < 1) return known
    const { gl } = this
    const { values, wide, high, cell } = ground.field
    const picture = known?.picture ?? gl.createTexture()
    const { heights, low, span } = this.heightsOf(ground)
    const px = new Uint8Array(2 * wide * high)
    for (const [i, off] of values.entries()) {
      px[2 * i] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - off / cell / SHADES_OVER)))
      const [x, y] = [Math.floor((i % wide) / COARSE), Math.floor(i / wide / COARSE)]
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
  // Metres, for some points of the field: enough to tell a hill from a tower.
  private heightsOf({ origin, field: { wide, high, cell, left, top } }: Ground): {
    heights: number[][]
    low: number
    span: number
  } {
    const metre = metreAt(origin)
    const steps = (count: number): number[] =>
      Array.from({ length: Math.ceil(count / COARSE) }, (_, i) => (i + 0.5) * COARSE)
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
  private highAt({ lat, lon }: Place): number {
    return this.map.queryTerrainElevation([lon, lat]) ?? 0
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In degrees.
function metreAt({ lat, lon }: Place): Place {
  const metre = MercatorCoordinate.fromLngLat([lon, lat]).meterInMercatorCoordinateUnits()
  return { lat: 360 * metre * Math.cos((lat * Math.PI) / 180), lon: 360 * metre }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From a px and how deep it is to metres east and north of a place.
export function backToMetres(matrix: ArrayLike<number>, { lat, lon }: Place): Float32Array {
  const at = MercatorCoordinate.fromLngLat([lon, lat])
  const metre = at.meterInMercatorCoordinateUnits()
  return new DOMMatrix(Array.from(matrix))
    .translate(at.x, at.y, 0)
    .scale(metre, -metre, metre)
    .inverse()
    .toFloat32Array()
}
