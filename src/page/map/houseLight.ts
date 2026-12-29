import { SUN } from '@/config/map'
import type { Corner, House } from './houses'

// The light among the houses of one tile, as a small picture. At each place it says up to which height it is in shadow, and
// how high the houses close by and further around it are. The ground, a wall and a roof all read their light from it.
export const LIGHT = {
  px: 1024,
  /** share of the tile that it goes on beyond each edge, so that two tiles meet without a line */
  beyond: 1 / 64,
  /** steps of the picture for each metre; what is higher counts as 63 m */
  perMetre: 4,
}

// Metres over which the houses close by and further around darken a place, and over which a shadow is softened.
const NEAR_M = 3.5
const AROUND_M = 11
const SOFT_M = 1.6
const DEGREE = Math.PI / 180

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lightOf(houses: House[], across: number): Uint8Array {
  const { px } = LIGHT
  const perPx = (across * (1 + 2 * LIGHT.beyond)) / px
  const heights = heightsOf(houses)
  const layers = [
    softened(shadowsOf(heights, perPx), SOFT_M / perPx),
    softened(heights, NEAR_M / perPx),
    softened(heights, AROUND_M / perPx),
  ]
  const light = new Uint8Array(4 * px * px)
  for (const [at, layer] of layers.entries()) {
    for (let i = 0; i < layer.length; i++) light[4 * i + at] = layer[i] ?? 0
  }
  return light
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses from straight above, the higher the brighter. The highest are drawn last.
function heightsOf(houses: House[]): Float32Array {
  const { px, beyond, perMetre } = LIGHT
  const pen = new OffscreenCanvas(px, px).getContext('2d', { willReadFrequently: true })
  const heights = new Float32Array(px * px)
  if (!pen) return heights
  const size = px / (1 + 2 * beyond)
  pen.setTransform(size, 0, 0, size, beyond * size, beyond * size)
  for (const { rings, top } of houses.toSorted((a, b) => a.top - b.top)) {
    pen.fillStyle = `rgb(${Math.min(255, Math.round(top * perMetre))} 0 0)`
    pen.beginPath()
    for (const ring of rings) wall(pen, ring)
    pen.fill()
  }
  const { data } = pen.getImageData(0, 0, px, px)
  for (let i = 0; i < heights.length; i++) heights[i] = ((data[4 * i] ?? 0) * (data[4 * i + 3] ?? 0)) / 255
  return heights
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wall(pen: OffscreenCanvasRenderingContext2D, ring: Corner[]): void {
  for (const [i, { x, y }] of ring.entries()) {
    if (i) pen.lineTo(x, y)
    else pen.moveTo(x, y)
  }
  pen.closePath()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Up to which height each place lies in the shadow of others. The sun stands in the north, so each row only asks the one
// above it, a little towards the sun, and a shadow gets lower and softer the further it falls.
function shadowsOf(heights: Float32Array, perPx: number): Float32Array {
  const { px, perMetre } = LIGHT
  const aside = Math.tan(SUN.from * DEGREE)
  const lower = (Math.hypot(1, aside) * perPx * perMetre) / Math.tan(SUN.down * DEGREE)
  const shadows = new Float32Array(px * px)
  const left = Math.floor(aside)
  const share = aside - left
  for (let y = 1; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const from = (y - 1) * px + Math.min(px - 1, Math.max(0, x + left))
      const to = (y - 1) * px + Math.min(px - 1, Math.max(0, x + left + 1))
      const one = Math.max(heights[from] ?? 0, shadows[from] ?? 0)
      const two = Math.max(heights[to] ?? 0, shadows[to] ?? 0)
      shadows[y * px + x] = Math.max(0, one * (1 - share) + two * share - lower)
    }
  }
  return shadows
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two even blurs each way look like a round one.
function softened(from: Float32Array, reach: number): Float32Array {
  const { px } = LIGHT
  const half = Math.max(1, Math.round(reach / 1.4))
  let layer = from
  for (const [step, line] of [[1, px], [px, 1], [1, px], [px, 1]] as const) layer = blurred(layer, step, line, half) // prettier-ignore
  return layer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `step` leads to the next place of a line, `line` to the next line.
function blurred(from: Float32Array, step: number, line: number, half: number): Float32Array {
  const { px } = LIGHT
  const into = new Float32Array(from.length)
  const wide = 2 * half + 1
  for (let l = 0; l < px; l++) {
    const start = l * line
    const at = (i: number): number => from[start + Math.min(px - 1, Math.max(0, i)) * step] ?? 0
    let sum = 0
    for (let i = -half; i <= half; i++) sum += at(i)
    for (let i = 0; i < px; i++) {
      into[start + i * step] = sum / wide
      sum += at(i + half + 1) - at(i - half)
    }
  }
  return into
}
