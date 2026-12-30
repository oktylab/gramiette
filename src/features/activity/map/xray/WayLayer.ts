import type { CustomLayerInterface, CustomRenderMethodInput, Map as Canvas } from 'maplibre-gl'
import { Program } from '@/features/activity/map/houses/Program'
import { rgb } from '@/features/activity/map/houses/rgb'
import { muchOf } from '@/features/activity/map/way/drawHere'
import { tunedInk } from '@/features/activity/map/way/ink/tunedInk'
import type { WayOnScreen } from '@/features/activity/map/way/WayOnScreen'
import { backToMetres, FieldPictures } from './FieldPictures'
import { GROUND_FRAGMENT, SCREEN_VERTEX } from './xrayShaders'
import type { WayPicture } from './WayPicture'
import type { Xray } from './Xray'

interface Chip {
  ground: Program
  fields: FieldPictures
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// On the ground and the houses, and under what is seen through: the ground where the phone was not sure, which wraps over
// whatever stands there, and the way itself while something is before it.
export class WayLayer implements CustomLayerInterface {
  readonly id = 'xray-way'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  private readonly xray: Xray
  private readonly way: WayOnScreen
  private readonly picture: WayPicture
  private chip: Chip | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, xray: Xray, way: WayOnScreen, picture: WayPicture) {
    this.picture = picture
    this.xray = xray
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
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onRemove(): void {
    this.way.isWrapped = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    this.drawGrounds(gl, input)
    this.picture.drawUnder(gl, this.xray, this.way)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawGrounds(gl: WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    const { chip, xray, way } = this
    const { grounds } = way
    const { theme, fine } = way.look
    chip?.fields.keep(grounds)
    const [depth, pictures] = [grounds.length ? xray.depth() : null, xray.pictures]
    way.isWrapped = !grounds.length || !!depth
    if (!chip || !depth || !pictures) return
    const { doubt, unsure } = tunedInk(theme, fine)
    const values = {
      ...(xray.frame?.values ?? xray.valuesOf(gl, input)),
      u_xray: xray.frame ? 1 : 0,
      u_ink: rgb(unsure),
      u_much: Math.min(1, doubt * muchOf(fine)),
    }
    for (const ground of grounds) {
      const { left, top, cell } = ground.field
      const u_back = backToMetres(input.defaultProjectionData.mainMatrix, ground.origin)
      const { picture, low, span } = chip.fields.of(ground)
      const field = { u_depth: depth, u_field: picture }
      chip.ground.use(
        { ...values, u_back, u_net: [left, top, cell], u_high: [low, span, 0] },
        { ...pictures, ...field },
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }
}
