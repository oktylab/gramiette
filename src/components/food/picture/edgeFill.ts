export const COLOURS = 8

const SOFT = 9

const LEAST_GAP = 1

const COVERS = 3

const CHANNELS = [0, 1, 2, COVERS]

const ALL = 255

const HALF = 0.5

const WEIGHTS = 4

export interface EdgeFill {
  background: string
  maskImage?: string
}

interface Shape {
  width: number
  height: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawing(): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas')
  canvas.width = COLOURS
  canvas.height = 2
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (context) context.imageSmoothingQuality = 'high'
  return context
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function edgeFill(pixels: Uint8ClampedArray, { width, height }: Shape): EdgeFill {
  const isTall = width < height
  const along = isTall ? 'to bottom' : 'to right'
  const size = isTall ? '50.5% 100%' : '100% 50.5%'
  const [first, other] = [colours(pixels, 0), colours(pixels, COLOURS)].map(
    (stops) => `linear-gradient(${along}, ${stops.join(', ')})`,
  )
  const background = `${first} 0 0 / ${size} no-repeat, ${other} 100% 100% / ${size} no-repeat`
  const gap = 100 * HALF * (1 - Math.min(width, height) / Math.max(width, height))
  if (gap < LEAST_GAP) return { background }
  const across = isTall ? 'to right' : 'to bottom'
  const ends = `transparent ${gap}%, #000 ${gap + SOFT}%, #000 ${100 - gap - SOFT}%, transparent ${100 - gap}%`
  return { background, maskImage: `linear-gradient(${across}, ${ends})` }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function colours(pixels: Uint8ClampedArray, from: number): string[] {
  const part = (at: number, channel: number): number =>
    pixels[(from + Math.min(Math.max(at, 0), COLOURS - 1)) * CHANNELS.length + channel] ?? 0
  return Array.from({ length: COLOURS }, (_, at) => {
    const [r, g, b, a = 0] = CHANNELS.map((channel) =>
      Math.round((part(at - 1, channel) + 2 * part(at, channel) + part(at + 1, channel)) / WEIGHTS),
    )
    return `rgb(${r} ${g} ${b} / ${(a / ALL).toFixed(2)}) ${((at + HALF) / COLOURS) * 100}%`
  })
}
