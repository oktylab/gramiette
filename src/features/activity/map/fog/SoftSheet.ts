import { Program } from '@/features/activity/map/houses/Program'
import { SHEET_FRAGMENT, SHEET_VERTEX } from './fogShaders'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A picture beside the map, with fewer px than the screen has, that is then laid over it.
export class SoftSheet {
  private readonly gl: WebGL2RenderingContext
  private readonly lay: Program
  private readonly picture: WebGLTexture
  private readonly frame: WebGLFramebuffer
  private size = ''

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    this.lay = new Program(gl, SHEET_VERTEX, SHEET_FRAGMENT)
    this.picture = gl.createTexture()
    this.frame = gl.createFramebuffer()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  isReady(again: () => void): boolean {
    return this.lay.isReady(again)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // From here on everything is drawn into it.
  begin(wide: number, high: number): void {
    const { gl } = this
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame)
    if (this.size !== `${wide}/${high}`) {
      this.size = `${wide}/${high}`
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.picture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR)
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.picture, 0)
    }
    gl.viewport(0, 0, wide, high)
    gl.colorMask(true, true, true, true)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  over(much: number): void {
    const { gl } = this
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    this.lay.use({ u_much: much }, { u_sheet: this.picture })
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}
