import type { Map as Canvas } from 'maplibre-gl'
import { Program } from '@/features/activity/map/houses/Program'
import type { WayOnScreen } from '@/features/activity/map/way/WayOnScreen'
import type { Xray } from './Xray'
import { PICTURE_FRAGMENT, SCREEN_VERTEX } from './xrayShaders'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way as a picture on the graphics chip, for as long as something stands before it.
export class WayPicture {
  private chip: { program: Program; picture: WebGLTexture } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    map.on('webglcontextlost', () => {
      this.chip = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  drawUnder(gl: WebGL2RenderingContext, xray: Xray, way: WayOnScreen): void {
    const sheet = xray.frame && way.picture()
    if (!sheet) return
    this.chip ??= { program: new Program(gl, SCREEN_VERTEX, PICTURE_FRAGMENT), picture: gl.createTexture() }
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.chip.picture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    this.draw(gl, xray, 1)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Some of it is drawn again over the glass, or it would be as dull as what lies behind that.
  drawOver(gl: WebGL2RenderingContext, xray: Xray, much: number): void {
    this.draw(gl, xray, much)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private draw(gl: WebGL2RenderingContext, { frame, pictures }: Xray, much: number): void {
    const { chip } = this
    if (!chip || !frame || !pictures) return
    chip.program.use({ ...frame.values, u_much: much }, { ...pictures, u_picture: chip.picture })
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}
