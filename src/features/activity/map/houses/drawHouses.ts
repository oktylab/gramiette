import type { Spot } from '@/features/activity/map/xray/panesOf'
import type { Xray } from '@/features/activity/map/xray/Xray'
import type { Body } from './HouseStock'
import type { Program } from './Program'

export interface Drawn {
  body: Body
  first: number
  count: number
  far: number
  /** where its box is on the screen */
  spot: Spot
}

export interface ShownTile {
  values: Record<string, number | number[] | Float32Array>
  drawn: Drawn[]
}

// What the shader leaves out.
const ALL = 0
const NOT_BEFORE_THE_WAY = 1
const ONLY_BEFORE_THE_WAY = 2

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without those that stand before the way, while it is seen through them.
export function drawHouses(gl: WebGL2RenderingContext, program: Program, shown: ShownTile[], xray: Xray): void {
  if (xray.frame) blend(gl)
  else gl.disable(gl.BLEND)
  draw(gl, program, shown, { xray, only: xray.frame ? NOT_BEFORE_THE_WAY : ALL })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Those that were left out, as glass. Only the nearest wall counts: behind it one looks onto the way, not onto more glass.
export function drawGlass(gl: WebGL2RenderingContext, program: Program, shown: ShownTile[], xray: Xray): void {
  const { frame } = xray
  if (!frame) return
  const isBefore = ({ spot }: Drawn): boolean => frame.spots.some((one) => isOver(one, spot))
  const near = shown
    .map((tile) => ({ ...tile, drawn: tile.drawn.filter(isBefore) }))
    .filter(({ drawn }) => drawn.length)
  blend(gl)
  for (const isSeen of [false, true]) {
    gl.colorMask(isSeen, isSeen, isSeen, isSeen)
    draw(gl, program, near, { xray, only: ONLY_BEFORE_THE_WAY })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function draw(
  gl: WebGL2RenderingContext,
  program: Program,
  shown: ShownTile[],
  { xray: { frame, pictures }, only }: { xray: Xray; only: number },
): void {
  gl.enable(gl.CULL_FACE)
  gl.cullFace(gl.BACK)
  gl.frontFace(gl.CW)
  for (const { values, drawn } of shown) {
    program.use({ ...values, u_xray: only, ...frame?.values }, pictures ?? {})
    for (const { body, first, count } of drawn) {
      gl.bindVertexArray(body.body)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * Uint32Array.BYTES_PER_ELEMENT)
    }
  }
  gl.bindVertexArray(null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The colours already hold how much of them is seen.
function blend(gl: WebGL2RenderingContext): void {
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
}

const isOver = (one: Spot, other: Spot): boolean =>
  one.west < other.east && other.west < one.east && one.south < other.north && other.south < one.north
