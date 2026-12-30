import type { Pull } from '@/features/activity/edit/tiles/pullEnd'
import { type Laid, pxAt } from './stripOf'

// The strip while an end is pulled: nothing moves but the border under the finger, and the tile beside it gives way.
export function pulledStrip(strip: Laid[], { tile, side, id }: Pull, times: number[]): Laid[] {
  const at = strip.findIndex((laid) => laid.tile === tile)
  const isEnd = side === 'to'
  const now = times[id] ?? 0
  const border = pxAt(strip, now)
  const [before, after] = [isEnd ? at : at - 1, isEnd ? at + 1 : at]
  return strip.map((laid, i) => {
    if (i === before) return { ...laid, width: Math.max(0, border - laid.left), seconds: now - laid.tile.began }
    const width = Math.max(0, laid.left + laid.width - border)
    if (i === after) return { ...laid, left: border, width, seconds: laid.tile.ended - now }
    return laid
  })
}
