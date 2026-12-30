import type { CustomLayerInterface, CustomRenderMethodInput, Map as Canvas } from 'maplibre-gl'
import { MAP_INK } from '@/config/map'
import type { HouseLayer } from '@/features/activity/map/houses/HouseLayer'
import { Program } from '@/features/activity/map/houses/Program'
import type { WayOnScreen } from '@/features/activity/map/way/WayOnScreen'
import { rgb } from '@/features/activity/map/houses/rgb'
import type { WayPicture } from './WayPicture'
import type { Xray } from './Xray'
import { OUTLINE_FRAGMENT, SCREEN_VERTEX } from './xrayShaders'

const EDGE = 0.2

interface Parts {
  xray: Xray
  houses: HouseLayer
  way: WayOnScreen
  picture: WayPicture
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Over the way: the houses before it, as glass with its edges. All is drawn then, so it also finds out what is hidden now.
export class GlassLayer implements CustomLayerInterface {
  readonly id = 'xray-glass'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  private readonly parts: Parts
  private outline: Program | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, parts: Parts) {
    this.parts = parts
    map.on('webglcontextlost', () => {
      this.outline = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(_map: Canvas, gl: WebGL2RenderingContext): void {
    this.outline ??= new Program(gl, SCREEN_VERTEX, OUTLINE_FRAGMENT)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    const { xray, houses, way, picture } = this.parts
    houses.renderGlass(gl)
    const { frame, pictures } = xray
    const depth = frame || xray.isCurious ? xray.depth() : null
    if (depth && frame && pictures) {
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      const u_ink = rgb(MAP_INK[way.look.theme].words)
      this.outline?.use(
        { ...frame.values, u_ink, u_much: Math.min(1, (EDGE * way.look.fine.glassEdge) / 100) },
        { ...pictures, u_depth: depth },
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      picture.drawOver(gl, xray, way.look.fine.glassWay / 100)
    }
    xray.look(gl, input, depth)
  }
}
