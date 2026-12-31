import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { MapProgram } from '@/frontend/services/map/canvas/MapProgram'
import type { MapWayOnScreen } from '@/frontend/services/map/line/MapWayOnScreen'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { rgb } from '@/frontend/utils/map/mapColour'
import { tunedInk } from '@/frontend/utils/map/mapInk'
import { MapDepthCopy } from './MapDepthCopy'
import { MapFieldPictures } from './MapFieldPictures'
import { MAP_GROUND_FRAGMENT, MAP_SCREEN_VERTEX } from './mapGround.shader'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Chip {
  ground: MapProgram
  fields: MapFieldPictures
  scene: MapDepthCopy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapGroundLayer implements CustomLayerInterface {
  readonly id: string
  readonly type: 'custom'
  readonly renderingMode: '3d'
  private readonly map: Canvas
  private readonly way: MapWayOnScreen
  private chip: Chip | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, way: MapWayOnScreen) {
    this.id = 'way-ground'
    this.type = 'custom'
    this.renderingMode = '3d'
    this.map = map
    this.way = way
    map.on('webglcontextlost', () => {
      this.chip = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(map: Canvas, gl: WebGL2RenderingContext): void {
    this.chip ??= {
      ground: new MapProgram(gl, MAP_SCREEN_VERTEX, MAP_GROUND_FRAGMENT),
      fields: new MapFieldPictures(gl, map),
      scene: new MapDepthCopy(gl),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onRemove(): void {
    this.way.isWrapped = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, { defaultProjectionData: { mainMatrix } }: CustomRenderMethodInput): void {
    const { chip, way } = this
    const { grounds } = way
    const { theme, fine } = way.look
    chip?.fields.keep(grounds)
    const isReady = !!grounds.length && !!chip?.ground.isReady(() => this.map.triggerRepaint())
    const isKnown = isReady && !!chip?.scene.take()
    way.isWrapped = !grounds.length || isKnown
    if (!chip || !isKnown) return
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const { doubt, unsure } = tunedInk(theme, fine)
    const values = {
      u_screen: [gl.drawingBufferWidth, gl.drawingBufferHeight, 0],
      u_range: this.rangeOf(gl),
      u_ink: rgb(unsure),
      u_much: Math.min(1, doubt * (fine.areaColour / 100)),
    }
    for (const ground of grounds) {
      const { left, top, cell } = ground.field
      const u_back = this.backToMetres(mainMatrix, ground.origin)
      const { picture, low, span } = chip.fields.of(ground)
      chip.ground.use(
        { ...values, u_back, u_net: [left, top, cell], u_high: [low, span, 0] },
        { u_depth: chip.scene.picture, u_field: picture },
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private backToMetres(matrix: ArrayLike<number>, { lat, lon }: LinePlace): Float32Array {
    const at = MercatorCoordinate.fromLngLat([lon, lat])
    const metre = at.meterInMercatorCoordinateUnits()
    return new DOMMatrix(Array.from(matrix))
      .translate(at.x, at.y, 0)
      .scale(metre, -metre, metre)
      .inverse()
      .toFloat32Array()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private rangeOf(gl: WebGL2RenderingContext): number {
    const range: unknown = gl.getParameter(gl.DEPTH_RANGE)
    return range instanceof Float32Array ? (range[1] ?? 1) : 1
  }
}
