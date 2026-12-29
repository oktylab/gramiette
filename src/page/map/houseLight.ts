import { distancesOf } from './houseDistances'
import type { Corner, House } from './houses'
import { shadowsOf } from './houseShadows'

// The light among the houses of one tile, as a small picture that the ground, the walls and the roofs all read. At each
// place it says up to which height it lies in shadow and how unsure that is, how far the nearest wall is, and how high
// the house behind it.
export const LIGHT = {
  px: 1024,
  /** share of the tile that it goes on beyond each edge, so that two tiles meet without a line */
  beyond: 1 / 64,
  /** steps of the picture for each metre of height; what is higher counts as 63 m */
  perMetre: 4,
  /** metres below the ground that a shadow is counted from, so that a place it just misses differs from one far away */
  below: 6,
  /** metres that the unsureness of a shadow goes up to */
  unsure: 16,
  /** metres from a wall: inside the house and outside it */
  inside: 2,
  outside: 11,
}
const FULL = 255

// What both halves of the light are worked out from.
export interface Plan {
  /** metres above the ground, 0 without a house */
  heights: Float32Array
  /** metres of a point */
  perPx: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lightOf(houses: House[], across: number): Uint8Array {
  const { px, beyond, perMetre, below, unsure, inside, outside } = LIGHT
  const plan = { heights: heightsOf(houses), perPx: (across * (1 + 2 * beyond)) / px }
  const { mean, spread } = shadowsOf(plan)
  const { distance, height } = distancesOf(houses, plan)
  const light = new Uint8ClampedArray(4 * px * px)
  for (let i = 0; i < px * px; i++) {
    light[4 * i] = ((mean[i] ?? 0) + below) * perMetre
    light[4 * i + 1] = ((spread[i] ?? 0) / unsure) * FULL
    light[4 * i + 2] = (((distance[i] ?? 0) + inside) / (inside + outside)) * FULL
    light[4 * i + 3] = (height[i] ?? 0) * perMetre
  }
  return new Uint8Array(light.buffer)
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
    pen.fillStyle = `rgb(${Math.min(FULL, Math.round(top * perMetre))} 0 0)`
    pen.beginPath()
    for (const ring of rings) wall(pen, ring)
    pen.fill()
  }
  const { data } = pen.getImageData(0, 0, px, px)
  for (let i = 0; i < heights.length; i++) {
    heights[i] = ((data[4 * i] ?? 0) * (data[4 * i + 3] ?? 0)) / FULL / perMetre
  }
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
