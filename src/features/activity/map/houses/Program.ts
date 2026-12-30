type Values = Record<string, number | number[] | Float32Array>

// Those before it are for whatever the program reads itself, and for the library.
const FIRST_UNIT = 4
// How often it is asked whether the chip is through with it.
const ASKS_MS = 30
// The word of the browser for that; without it nobody can tell, and the first use waits.
const CAN_ASK = 'KHR_parallel_shader_compile'
const COMPLETION_STATUS = 0x91b1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two shaders of the graphics chip that work together, and the places of what they are told.
export class Program {
  private readonly gl: WebGL2RenderingContext
  private readonly program: WebGLProgram
  private isMade: boolean
  private readonly places = new Map<string, WebGLUniformLocation | null>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.gl = gl
    this.isMade = !gl.getExtension(CAN_ASK)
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
  // The chip takes long to make it, up to seconds. Whoever uses it before then makes the whole app stand still, taps
  // included. So draw nothing with it until this says so; `again` is called when it is worth another try.
  isReady(again: () => void): boolean {
    this.isMade ||= this.gl.isContextLost() || !!this.gl.getProgramParameter(this.program, COMPLETION_STATUS)
    if (!this.isMade) setTimeout(again, ASKS_MS)
    return this.isMade
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Whatever `values` holds goes to the shaders by its name; a list of 16 is a matrix, and every other one goes in threes.
  use(values: Values, pictures: Record<string, WebGLTexture> = {}): void {
    const { gl } = this
    gl.useProgram(this.program)
    for (const [name, value] of Object.entries(values)) {
      const place = this.placeOf(name)
      if (typeof value === 'number') gl.uniform1f(place, value)
      else if (value.length === 16) gl.uniformMatrix4fv(place, false, value)
      else gl.uniform3fv(place, value)
    }
    for (const [i, [name, picture]] of Object.entries(pictures).entries()) {
      gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT + i)
      gl.bindTexture(gl.TEXTURE_2D, picture)
      gl.uniform1i(this.placeOf(name), FIRST_UNIT + i)
    }
    gl.activeTexture(gl.TEXTURE0)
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
