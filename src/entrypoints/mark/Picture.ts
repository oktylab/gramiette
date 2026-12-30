import type { Line } from './lineOf'
import { CORNERS, LINES } from './shaders'
import { AROUND, MOST } from './mark.const'

const NONE: Line = { ends: [0, 0, 0, 0], top: 0, low: 0, alpha: 0 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Draws the lines on a canvas, in one colour on nothing.
export class Picture {
  private readonly gl: WebGL2RenderingContext
  private readonly uniforms: Record<'ends' | 'look' | 'goo', WebGLUniformLocation | null>

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: OffscreenCanvas, ink: number[]) {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
    if (!gl) throw new Error('no WebGL')
    this.gl = gl
    const program = programOf(gl)
    const corner = gl.getAttribLocation(program, 'corner')
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    // one triangle that covers everything
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    gl.useProgram(program)
    gl.uniform1f(gl.getUniformLocation(program, 'pixel'), (2 * AROUND) / canvas.width)
    gl.uniform3fv(gl.getUniformLocation(program, 'ink'), ink)
    this.uniforms = {
      ends: gl.getUniformLocation(program, 'ends'),
      look: gl.getUniformLocation(program, 'look'),
      goo: gl.getUniformLocation(program, 'goo'),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(lines: Line[], goo: number): void {
    const { gl, uniforms } = this
    // always so many: what is not there cannot be seen
    const shown = Array.from({ length: MOST }, (_, i) => lines[i] ?? NONE)
    gl.uniform4fv(
      uniforms.ends,
      shown.flatMap(({ ends }) => ends),
    )
    gl.uniform3fv(
      uniforms.look,
      shown.flatMap(({ top, low, alpha }) => [top, low, alpha]),
    )
    gl.uniform1f(uniforms.goo, goo)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function programOf(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, LINES],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('no shader')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'no program')
  return program
}
