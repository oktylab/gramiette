import { Program } from '@/features/activity/map/houses/Program'
import { PROBE_FRAGMENT, PROBE_VERTEX } from './probeShaders'

// As many places as can be asked about at once: the answers are the px of a small square picture.
const SIDE = 64
const ASKS_MS = 6

interface Behind {
  any: Uint8Array
  hill: Uint8Array
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Asks the graphics chip whether something is nearer than some points, and fetches the answer when it is ready: waiting for it
// would stop the map.
export class DepthProbe {
  static readonly most = SIDE * SIDE
  isBusy = false
  private readonly gl: WebGL2RenderingContext
  private readonly program: Program
  private readonly answers: WebGLFramebuffer
  private readonly points: WebGLBuffer
  private readonly body: WebGLVertexArrayObject
  private readonly fetched: WebGLBuffer

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    this.program = new Program(gl, PROBE_VERTEX, PROBE_FRAGMENT)
    this.answers = gl.createFramebuffer()
    this.points = gl.createBuffer()
    this.body = gl.createVertexArray()
    this.fetched = gl.createBuffer()
    const picture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, picture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SIDE, SIDE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.answers)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindVertexArray(this.body)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.fetched)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, 4 * DepthProbe.most, gl.STREAM_READ)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `points` are three numbers each, from -1 to 1 over the screen and into it. The answer has a 1 for each that is behind
  // something, and for each that is behind a hill.
  ask(
    points: Float32Array,
    { range, ...depths }: { range: number; u_depth: WebGLTexture; u_hill: WebGLTexture },
    tell: (behind: Behind) => void,
  ): void {
    const { gl } = this
    const count = points.length / 3
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.answers)
    gl.viewport(0, 0, SIDE, SIDE)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    this.program.use({ u_side: SIDE, u_far: range }, depths)
    gl.bindVertexArray(this.body)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points)
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STREAM_DRAW)
    gl.drawArrays(gl.POINTS, 0, count)
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.fetched)
    gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, 0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    this.fetch(count, tell)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private fetch(count: number, tell: (behind: Behind) => void): void {
    const { gl } = this
    const isDone = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!isDone) return
    gl.flush()
    this.isBusy = true
    const look = (): void => {
      const state = gl.isContextLost() ? gl.WAIT_FAILED : gl.clientWaitSync(isDone, 0, 0)
      if (state === gl.TIMEOUT_EXPIRED) {
        setTimeout(look, ASKS_MS)
        return
      }
      this.isBusy = false
      gl.deleteSync(isDone)
      if (state === gl.WAIT_FAILED) return
      const px = new Uint8Array(4 * count)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.fetched)
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      const of = (channel: number): Uint8Array =>
        px.filter((_, i) => i % 4 === channel).map((much) => (much > 127 ? 1 : 0))
      tell({ any: of(0), hill: of(1) })
    }
    setTimeout(look, ASKS_MS)
  }
}
