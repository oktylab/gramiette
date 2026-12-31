import { MARK_DIAL } from '@/frontend/config/mark/markMotion'
import type { MarkLine } from './markDrawing'
import { MARK_FRAGMENT, MARK_VERTEX } from './mark.shader'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MarkPicture {
  private readonly gl: WebGL2RenderingContext
  private readonly uniforms: Record<'ends' | 'look' | 'goo', WebGLUniformLocation | null>

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: OffscreenCanvas, ink: number[]) {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
    if (!gl) throw new Error('no WebGL')
    this.gl = gl
    const program = this.programOf(gl)
    const corner = gl.getAttribLocation(program, 'corner')
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    gl.useProgram(program)
    gl.uniform1f(gl.getUniformLocation(program, 'pixel'), (2 * MARK_DIAL.aroundPx) / canvas.width)
    gl.uniform3fv(gl.getUniformLocation(program, 'ink'), ink)
    this.uniforms = {
      ends: gl.getUniformLocation(program, 'ends'),
      look: gl.getUniformLocation(program, 'look'),
      goo: gl.getUniformLocation(program, 'goo'),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(lines: MarkLine[], goo: number): void {
    const { gl, uniforms } = this
    const shown = Array.from(
      { length: MARK_DIAL.mostLines },
      (_, i) => lines[i] ?? { ends: [0, 0, 0, 0], top: 0, low: 0, alpha: 0 },
    )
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private programOf(gl: WebGL2RenderingContext): WebGLProgram {
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, MARK_VERTEX],
      [gl.FRAGMENT_SHADER, MARK_FRAGMENT],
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
}
