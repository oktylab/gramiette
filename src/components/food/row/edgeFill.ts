import { ALL, CHANNELS, COLOURS, HALF, LEAST_GAP, SOFT, WEIGHTS } from './edgeFill.const'

// What goes around a picture that is not square, as style: the square behind it, and how its own edges end.
export interface EdgeFill {
  background: string
  maskImage?: string
}

export interface Shape {
  width: number
  height: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `pixels` is RGBA: the colours of the first edge, then those of the other. The space beside the picture goes on with what
// its edge shows at that height, so that white stays white and a shelf stays a shelf.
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
// Each with a part of the ones next to it, or a letter at the edge would be a stripe.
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
