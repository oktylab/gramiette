import type { CustomLayerInterface, CustomRenderMethodInput, Map as Canvas } from 'maplibre-gl'
import { Program } from '@/features/activity/map/houses/Program'
import { rgb } from '@/features/activity/map/houses/rgb'
import { muchOf } from '@/features/activity/map/way/drawHere'
import { tunedInk } from '@/features/activity/map/way/ink/tunedInk'
import type { WayOnScreen } from '@/features/activity/map/way/WayOnScreen'
import { DepthCopy } from './DepthCopy'
import { backToMetres, FieldPictures } from './FieldPictures'
import { GROUND_FRAGMENT, SCREEN_VERTEX } from './groundShaders'

interface Chip {
  ground: Program
  fields: FieldPictures
  scene: DepthCopy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The ground where the phone was not sure, wrapped over the hills and houses that stand there. The way lies over all of it, on
// a sheet of its own.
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
    // how far away everything is that is drawn by now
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
// The library keeps the farthest depths for itself.
function rangeOf(gl: WebGL2RenderingContext): number {
  const range: unknown = gl.getParameter(gl.DEPTH_RANGE)
  return range instanceof Float32Array ? (range[1] ?? 1) : 1
}
