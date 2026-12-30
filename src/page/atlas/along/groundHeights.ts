import { HILLS, MAP_ZOOM } from '@/config/map'
import type { Square } from '@/page/atlas/tiles/square'

const FLAT: Heights = { metres: new Float32Array(0), width: 0, height: 0 }

export interface Site {
  across: number
  groundAt: (x: number, y: number) => number
}

export interface Heights {
  metres: Float32Array
  width: number
  height: number
}

const partsOf = (square: Square): number => 2 ** (square.z - MAP_ZOOM.ground)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groundSquareOf(square: Square): Square {
  const parts = partsOf(square)
  return { z: MAP_ZOOM.ground, x: Math.floor(square.x / parts), y: Math.floor(square.y / parts) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function heightsOf(bytes: ArrayBuffer): Promise<Heights> {
  if (!bytes.byteLength) return FLAT
  const picture = await createImageBitmap(new Blob([bytes]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const { width, height } = picture
  const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
  pen?.drawImage(picture, 0, 0)
  picture.close()
  const data = pen?.getImageData(0, 0, width, height).data
  if (!data) return FLAT
  const metres = new Float32Array(width * height)
  for (let i = 0; i < metres.length; i++)
    metres[i] = (data[4 * i] ?? 0) * 256 + (data[4 * i + 1] ?? 0) + (data[4 * i + 2] ?? 0) / 256 - 32_768
  return { metres, width, height }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function metresAt({ metres, width, height }: Heights, x: number, y: number): number | null {
  if (!metres.length) return null
  const [right, below] = [width - 1, height - 1]
  const [across, down] = [x * width - 0.5, y * height - 0.5]
  const [left, top] = [Math.floor(across), Math.floor(down)]
  const [east, south] = [across - left, down - top]
  const [x0, x1] = [Math.min(right, Math.max(0, left)), Math.min(right, Math.max(0, left + 1))]
  const [y0, y1] = [width * Math.min(below, Math.max(0, top)), width * Math.min(below, Math.max(0, top + 1))]
  const upper = (metres[y0 + x0] ?? 0) * (1 - east) + (metres[y0 + x1] ?? 0) * east
  const lower = (metres[y1 + x0] ?? 0) * (1 - east) + (metres[y1 + x1] ?? 0) * east
  return upper * (1 - south) + lower * south
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groundOf(square: Square, heights: Heights): Site['groundAt'] {
  const [parts, of] = [partsOf(square), groundSquareOf(square)]
  return (x, y) => (metresAt(heights, (square.x + x) / parts - of.x, (square.y + y) / parts - of.y) ?? 0) * HILLS.raised
}
