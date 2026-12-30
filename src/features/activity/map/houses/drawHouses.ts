import type { Body } from './HouseStock'
import type { Program } from './Program'

export interface Drawn {
  body: Body
  first: number
  count: number
  far: number
}

export interface ShownTile {
  values: Record<string, number | number[] | Float32Array>
  drawn: Drawn[]
}

export function drawHouses(gl: WebGL2RenderingContext, program: Program, shown: ShownTile[]): void {
  gl.disable(gl.BLEND)
  gl.enable(gl.CULL_FACE)
  gl.cullFace(gl.BACK)
  gl.frontFace(gl.CW)
  for (const { values, drawn } of shown) {
    program.use(values)
    for (const { body, first, count } of drawn) {
      gl.bindVertexArray(body.body)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * Uint32Array.BYTES_PER_ELEMENT)
    }
  }
  gl.bindVertexArray(null)
}
