import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { Program } from '@/map/gl/Program'
import { HEAD } from '@/map/gl/shaderHead'
import { muchOf } from '@/map/way/drawHere'
import type { WayOnScreen } from '@/map/way/WayOnScreen'
import type { Place } from '@/rules/activity/line/line'
import { rgb } from '@/rules/map/colour'
import { tunedInk } from '@/rules/map/ink'
import { DepthCopy } from './DepthCopy'
import { FieldPictures } from './FieldPictures'

const SCREEN_VERTEX = `${HEAD}
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(2.0 * corner - 1.0, 0.0, 1.0);
}`

const GROUND_FRAGMENT = `${HEAD}
uniform highp sampler2D u_depth;
uniform sampler2D u_field;
uniform vec3 u_screen;
uniform float u_range;
uniform mat4 u_back;
uniform vec3 u_net;
uniform vec3 u_high;
uniform vec3 u_ink;
uniform float u_much;
const vec2 TOWER = vec2(18.0, 48.0);
out vec4 color;
void main() {
  vec2 at = gl_FragCoord.xy / u_screen.xy;
  float depth = texture(u_depth, at).r;
  vec4 place = u_back * vec4(2.0 * vec3(at, depth / u_range) - 1.0, 1.0);
  vec2 cell = ((place.xy / place.w - u_net.xy) / u_net.z + 0.5) / vec2(textureSize(u_field, 0));
  vec2 field = texture(u_field, cell).rg;
  float soft = clamp(0.7 * length(vec2(dFdx(field.r), dFdy(field.r))), 0.004, 0.2);
  float high = place.z / place.w - u_high.x - field.g * u_high.y;
  bool isOnIt = depth < u_range && min(cell.x, cell.y) > 0.0 && max(cell.x, cell.y) < 1.0;
  float inside = isOnIt ? smoothstep(0.5 - soft, 0.5 + soft, field.r) : 0.0;
  float seen = inside * (1.0 - smoothstep(TOWER.x, TOWER.y, high));
  if (seen < 0.002) discard;
  color = vec4(u_ink * seen, seen) * u_much;
}`

interface Chip {
  ground: Program
  fields: FieldPictures
  scene: DepthCopy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GroundLayer implements CustomLayerInterface {
  readonly id = 'way-ground'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  private readonly map: Canvas
  private readonly way: WayOnScreen
  private chip: Chip | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, way: WayOnScreen) {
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
      ground: new Program(gl, SCREEN_VERTEX, GROUND_FRAGMENT),
      fields: new FieldPictures(gl, map),
      scene: new DepthCopy(gl),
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
      u_range: rangeOf(gl),
      u_ink: rgb(unsure),
      u_much: Math.min(1, doubt * muchOf(fine)),
    }
    for (const ground of grounds) {
      const { left, top, cell } = ground.field
      const u_back = backToMetres(mainMatrix, ground.origin)
      const { picture, low, span } = chip.fields.of(ground)
      chip.ground.use(
        { ...values, u_back, u_net: [left, top, cell], u_high: [low, span, 0] },
        { u_depth: chip.scene.picture, u_field: picture },
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function backToMetres(matrix: ArrayLike<number>, { lat, lon }: Place): Float32Array {
  const at = MercatorCoordinate.fromLngLat([lon, lat])
  const metre = at.meterInMercatorCoordinateUnits()
  return new DOMMatrix(Array.from(matrix))
    .translate(at.x, at.y, 0)
    .scale(metre, -metre, metre)
    .inverse()
    .toFloat32Array()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rangeOf(gl: WebGL2RenderingContext): number {
  const range: unknown = gl.getParameter(gl.DEPTH_RANGE)
  return range instanceof Float32Array ? (range[1] ?? 1) : 1
}
