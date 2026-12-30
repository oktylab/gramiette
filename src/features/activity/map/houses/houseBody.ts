import { FOOT } from '@/page/map/footShade'
import { type Mesh, WRITTEN } from '@/page/map/houseMesh'

const BYTES = 2

// How the numbers of a corner reach the graphics chip: small ones of 8 bits as shares of one.
interface Written {
  numbers: number
  parts: { size: number; isSmall: boolean; from: number }[]
}
export const AS_HOUSE: Written = {
  numbers: WRITTEN.numbers,
  parts: [
    { size: 4, isSmall: false, from: 0 },
    { size: 4, isSmall: true, from: 8 },
    { size: 2, isSmall: false, from: 12 },
  ],
}
export const AS_FOOT: Written = {
  numbers: FOOT.numbers,
  parts: [
    { size: 2, isSmall: false, from: 0 },
    { size: 4, isSmall: true, from: 4 },
    { size: 2, isSmall: false, from: 8 },
  ],
}

export interface Body {
  body: WebGLVertexArrayObject
  buffers: WebGLBuffer[]
  count: number
}

export const bytesOf = ({ corners, order }: Mesh): number => corners.byteLength + order.byteLength

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bodyOf(gl: WebGL2RenderingContext, { corners, order }: Mesh, { numbers, parts }: Written): Body {
  const body = gl.createVertexArray()
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  const [places = null, triangles = null] = buffers
  gl.bindVertexArray(body)
  gl.bindBuffer(gl.ARRAY_BUFFER, places)
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  for (const [at, { size, isSmall, from }] of parts.entries()) {
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, isSmall ? gl.BYTE : gl.SHORT, isSmall, numbers * BYTES, from)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return { body, buffers, count: order.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drop(gl: WebGL2RenderingContext, { body, buffers }: Body): void {
  gl.deleteVertexArray(body)
  for (const buffer of buffers) gl.deleteBuffer(buffer)
}
