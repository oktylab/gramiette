import type { MapHeights } from '@/frontend/utils/map/mapHeights'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function mapHeightPicture(bytes: ArrayBuffer): Promise<MapHeights> {
  if (!bytes.byteLength) return { metres: new Float32Array(0), width: 0, height: 0 }
  const picture = await createImageBitmap(new Blob([bytes]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const { width, height } = picture
  const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
  pen?.drawImage(picture, 0, 0)
  picture.close()
  const data = pen?.getImageData(0, 0, width, height).data
  if (!data) return { metres: new Float32Array(0), width: 0, height: 0 }
  const metres = new Float32Array(width * height)
  for (let i = 0; i < metres.length; i++)
    metres[i] = (data[4 * i] ?? 0) * 256 + (data[4 * i + 1] ?? 0) + (data[4 * i + 2] ?? 0) / 256 - 32_768
  return { metres, width, height }
}
