import type { Mesh } from '@/map/houses/mesh/MeshPile'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import type { Ready } from './HouseStock'
import { SETTLED_S } from './houseView'

const BYTES = 2

export interface Written {
  numbers: number
  parts: { size: number; isSmall: boolean; from: number }[]
}

export interface Body {
  body: WebGLVertexArrayObject
  buffers: WebGLBuffer[]
  count: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function oldestOf<Thing>(things: Map<string, Thing | null>, most: number): [string, Thing][] {
  const ready = [...things].flatMap(([key, thing]): [string, Thing][] => (thing ? [[key, thing]] : []))
  return ready.slice(0, Math.max(0, ready.length - most))
}

export const ageOf = ({ since }: Ready): number =>
  reducedMotion() ? SETTLED_S : (performance.now() - (since ?? 0)) / 1000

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
