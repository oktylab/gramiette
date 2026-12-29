////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two shaders of the graphics chip that work together, and the places of what they are told.
export class Program {
  private readonly gl: WebGL2RenderingContext
  private readonly program: WebGLProgram
  private readonly places = new Map<string, WebGLUniformLocation | null>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.gl = gl
    this.program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)
      if (!shader) continue
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(this.program, shader)
    }
    gl.linkProgram(this.program)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Whatever `values` holds goes to the shaders by its name; a list of 16 is a matrix, and every other one goes in threes.
  use(values: Record<string, number | number[] | Float32Array>): void {
    const { gl } = this
    gl.useProgram(this.program)
    for (const [name, value] of Object.entries(values)) {
      const place = this.placeOf(name)
      if (typeof value === 'number') gl.uniform1f(place, value)
      else if (value.length === 16) gl.uniformMatrix4fv(place, false, value)
      else gl.uniform3fv(place, value)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private placeOf(name: string): WebGLUniformLocation | null {
    const known = this.places.get(name)
    if (known !== undefined) return known
    const place = this.gl.getUniformLocation(this.program, name)
    this.places.set(name, place)
    return place
  }
}
