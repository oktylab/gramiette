import type { UiSize } from '@/frontend/schemas/uiShapes'
import { FOOD_PICTURE_EDGE } from '@/frontend/config/foods/food'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodEdgeFill {
  background: string
  maskImage?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodEdgeFill(pixels: Uint8ClampedArray, { width, height }: UiSize): FoodEdgeFill {
  const isTall = width < height
  const along = isTall ? 'to bottom' : 'to right'
  const size = isTall ? '50.5% 100%' : '100% 50.5%'
  const [first, other] = [colours(pixels, 0), colours(pixels, FOOD_PICTURE_EDGE.colours)].map(
    (stops) => `linear-gradient(${along}, ${stops.join(', ')})`,
  )
  const background = `${first} 0 0 / ${size} no-repeat, ${other} 100% 100% / ${size} no-repeat`
  const gap = 50 * (1 - Math.min(width, height) / Math.max(width, height))
  if (gap < 1) return { background }
  const across = isTall ? 'to right' : 'to bottom'
  const { softPercent: soft } = FOOD_PICTURE_EDGE
  const ends = `transparent ${gap}%, #000 ${gap + soft}%, #000 ${100 - gap - soft}%, transparent ${100 - gap}%`
  return { background, maskImage: `linear-gradient(${across}, ${ends})` }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function colours(pixels: Uint8ClampedArray, from: number): string[] {
  const { colours: count } = FOOD_PICTURE_EDGE
  const part = (at: number, channel: number): number =>
    pixels[(from + Math.min(Math.max(at, 0), count - 1)) * 4 + channel] ?? 0
  return Array.from({ length: count }, (_, at) => {
    const [red, green, blue, cover = 0] = [0, 1, 2, 3].map((channel) =>
      Math.round((part(at - 1, channel) + 2 * part(at, channel) + part(at + 1, channel)) / 4),
    )
    return `rgb(${red} ${green} ${blue} / ${(cover / 255).toFixed(2)}) ${((at + 0.5) / count) * 100}%`
  })
}
