////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How far away the nearest thing is in each px of the screen, as a picture that a shader can read.
export class DepthCopy {
  readonly picture: WebGLTexture
  private readonly gl: WebGL2RenderingContext
  private readonly into: WebGLFramebuffer
  private size = ''
  private canCopy: boolean | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    this.picture = gl.createTexture()
    this.into = gl.createFramebuffer()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // False on a chip that does not give it away, which is found out once.
  take(): boolean {
    if (this.canCopy === false) return false
    const { gl } = this
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.into)
    if (this.size !== `${width} ${height}`) {
      this.size = `${width} ${height}`
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.picture)
      const [kind, type] = [gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8]
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH24_STENCIL8, width, height, 0, kind, type, null)
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
      gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, this.picture, 0)
    }
    if (this.canCopy === null) while (gl.getError() !== gl.NO_ERROR);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    this.canCopy ??= gl.getError() === gl.NO_ERROR
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return this.canCopy
  }
}
