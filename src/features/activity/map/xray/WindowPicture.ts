import { Program } from '@/features/activity/map/houses/Program'
import { WINDOW_FRAGMENT, WINDOW_VERTEX } from './xrayShaders'

export interface Pane {
  /** px of both ends of a piece of the way */
  ends: [number, number, number, number]
  /** how deep both are in the screen, from 0 to 1, and how far the window is open there */
  far: [number, number, number, number]
  /** how far that is because of a hill */
  hill: [number, number]
}

// It is soft, so a picture with fewer px does.
const COARSE = 4
const NUMBERS = 12

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two pictures of the screen: how far it is open in each px, for all and for a hill alone, and how far away the way is there.
export class WindowPicture {
  readonly open: WebGLTexture
  readonly way: WebGLTexture
  private readonly gl: WebGL2RenderingContext
  private readonly program: Program
  private readonly into: WebGLFramebuffer
  private readonly corners: WebGLBuffer
  private readonly body: WebGLVertexArrayObject
  private size = ''

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    this.program = new Program(gl, WINDOW_VERTEX, WINDOW_FRAGMENT)
    this.open = gl.createTexture()
    this.way = gl.createTexture()
    this.into = gl.createFramebuffer()
    this.corners = gl.createBuffer()
    this.body = gl.createVertexArray()
    gl.bindVertexArray(this.body)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corners)
    for (const [place, size, from] of [
      [0, 4, 0],
      [1, 4, 4],
      [2, 4, 8],
    ] as const) {
      gl.enableVertexAttribArray(place)
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, 4 * NUMBERS, 4 * from)
    }
    gl.bindVertexArray(null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `reach` is the px that are all glass on each side of the way, and those where that ends. Where panes lie over each other the
  // most open one counts, and the way that is farther off.
  draw(panes: Pane[], values: { u_screen: number[]; u_lens: number[]; u_reach: number[] }): void {
    const { gl } = this
    this.fit()
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.into)
    gl.viewport(0, 0, Math.ceil(gl.drawingBufferWidth / COARSE), Math.ceil(gl.drawingBufferHeight / COARSE))
    gl.colorMask(true, true, true, true)
    gl.depthMask(true)
    gl.clearColor(0, 0, 0, 0)
    gl.clearDepth(0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.disable(gl.CULL_FACE)
    this.program.use(values)
    gl.bindVertexArray(this.body)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corners)
    const numbers = panes.flatMap((pane) => cornersOf(pane, values.u_reach[1] ?? 0))
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(numbers), gl.STREAM_DRAW)
    const count = numbers.length / NUMBERS
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendEquation(gl.MAX)
    gl.drawArrays(gl.TRIANGLES, 0, count)
    gl.blendEquation(gl.FUNC_ADD)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.GREATER)
    gl.colorMask(false, false, false, false)
    gl.drawArrays(gl.TRIANGLES, 0, count)
    gl.colorMask(true, true, true, true)
    gl.depthFunc(gl.LEQUAL)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private fit(): void {
    const { gl } = this
    const [width, height] = [Math.ceil(gl.drawingBufferWidth / COARSE), Math.ceil(gl.drawingBufferHeight / COARSE)]
    if (this.size === `${width} ${height}`) return
    this.size = `${width} ${height}`
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.into)
    gl.activeTexture(gl.TEXTURE0)
    for (const [picture, smooth] of [
      [this.open, gl.LINEAR],
      [this.way, gl.NEAREST],
    ] as const) {
      gl.bindTexture(gl.TEXTURE_2D, picture)
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, smooth)
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    }
    const [kind, type] = [gl.DEPTH_COMPONENT, gl.UNSIGNED_INT]
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, width, height, 0, kind, type, null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.way, 0)
    gl.bindTexture(gl.TEXTURE_2D, this.open)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.open, 0)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two triangles around it, with room on every side.
function cornersOf({ ends, far, hill }: Pane, room: number): number[] {
  const [ax, ay, bx, by] = ends
  const long = Math.hypot(bx - ax, by - ay) || 1
  const [x, y] = [((bx - ax) / long) * room, ((by - ay) / long) * room]
  const [a, b, c, d] = [
    [ax - x - y, ay - y + x],
    [ax - x + y, ay - y - x],
    [bx + x - y, by + y + x],
    [bx + x + y, by + y - x],
  ]
  return [a, b, c, c, b, d].flatMap((corner = []) => [...ends, ...far, ...corner, ...hill])
}
