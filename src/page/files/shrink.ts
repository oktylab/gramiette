import { PHOTO } from '@/config/photos'

const PREFIX = 'data:image/jpeg;base64,'

const QUALITIES = [0.8, 0.6, 0.4, 0.2]

interface Size {
  width: number
  height: number
}

export const jpegSource = (data: string): string => PREFIX + data

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sizeWithin({ width, height }: Size, side: number): Size {
  const scale = Math.min(1, side / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shrink(picture: CanvasImageSource, size: Size): string {
  if (!size.width || !size.height) throw new Error('nothing to draw')
  const { width, height } = sizeWithin(size, PHOTO.side)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.drawImage(picture, 0, 0, width, height)
  for (const quality of QUALITIES) {
    const data = canvas.toDataURL('image/jpeg', quality).slice(PREFIX.length)
    if (data && data.length <= PHOTO.letters) return data
  }
  throw new Error('too large')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function shrinkFile(file: Blob): Promise<string> {
  const address = URL.createObjectURL(file)
  try {
    const picture = await load(address)
    return shrink(picture, { width: picture.naturalWidth, height: picture.naturalHeight })
  } finally {
    URL.revokeObjectURL(address)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function load(address: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const picture = new Image()
    picture.onload = () => resolve(picture)
    picture.onerror = () => reject(new Error('not a picture'))
    picture.src = address
  })
}
