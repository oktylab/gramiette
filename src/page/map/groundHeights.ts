import { HILLS, MAP_ZOOM } from '@/config/map'
import type { Corner } from './houses'
import type { Square } from './square'

const partsOf = (square: Square): number => 2 ** (square.z - MAP_ZOOM.ground)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The tile with the heights of the ground that a smaller one lies in.
export function groundSquareOf(square: Square): Square {
  const parts = partsOf(square)
  return { z: MAP_ZOOM.ground, x: Math.floor(square.x / parts), y: Math.floor(square.y / parts) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How high the ground is inside one tile, raised as the hills on the map are. Without its heights all is flat.
export async function groundOf(square: Square, bytes: ArrayBuffer): Promise<(corner: Corner) => number> {
  const [parts, of] = [partsOf(square), groundSquareOf(square)]
  if (!bytes.byteLength) return () => 0
  const picture = await createImageBitmap(new Blob([bytes]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const { width, height } = picture
  const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
  pen?.drawImage(picture, 0, 0)
  const data = pen?.getImageData(0, 0, width, height).data
  if (!data) return () => 0

  const at = (x: number, y: number): number => {
    const i = 4 * (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x)))
    return (data[i] ?? 0) * 256 + (data[i + 1] ?? 0) + (data[i + 2] ?? 0) / 256 - 32_768
  }
  return ({ x, y }) => {
    const across = ((square.x + x) / parts - of.x) * width - 0.5
    const down = ((square.y + y) / parts - of.y) * height - 0.5
    const [left, top] = [Math.floor(across), Math.floor(down)]
    const [right, below] = [across - left, down - top]
    const upper = at(left, top) * (1 - right) + at(left + 1, top) * right
    const lower = at(left, top + 1) * (1 - right) + at(left + 1, top + 1) * right
    return (upper * (1 - below) + lower * below) * HILLS.raised
  }
}
