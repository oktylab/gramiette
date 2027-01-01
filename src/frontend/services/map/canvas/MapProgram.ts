import { MAP_STYLE } from '@/frontend/config/map/mapLook'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Values = Record<string, number | number[] | Float32Array>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapProgram {
  private readonly gl: WebGL2RenderingContext
  private readonly program: WebGLProgram
  private readonly asked: KHR_parallel_shader_compile | null
  private isMade: boolean
  private readonly places = new Map<string, WebGLUniformLocation | null>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.gl = gl
    this.asked = gl.getExtension('KHR_parallel_shader_compile')
    this.isMade = !this.asked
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
  isReady(again: () => void): boolean {
    const { gl, asked } = this
    this.isMade ||= gl.isContextLost() || !!gl.getProgramParameter(this.program, asked?.COMPLETION_STATUS_KHR ?? 0)
    if (!this.isMade) setTimeout(again, 30)
    return this.isMade
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      const unit = MAP_STYLE.firstFreeTexture + i
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, picture)
      gl.uniform1i(this.placeOf(name), unit)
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
