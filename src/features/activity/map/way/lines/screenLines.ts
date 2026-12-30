import type { Place } from '@/rules/activity/distance'
import type { WayLine } from './wayLines'

export interface Dot {
  x: number
  y: number
  id: number
}

export interface ScreenLine {
  is: WayLine['is']
  /** what lies behind the eye of a leaning map cuts it in pieces */
  pieces: Dot[][]
}

// The lines on the screen, in px.
export function screenLines(
  lines: WayLine[],
  project: (place: Place) => { x: number; y: number },
  isBefore: (place: Place) => boolean,
): ScreenLine[] {
  return lines.map(({ is, places, ids }) => {
    const pieces: Dot[][] = []
    let isDown = false
    for (const [i, place] of places.entries()) {
      const isSeen = isBefore(place)
      if (isSeen && !isDown) pieces.push([])
      if (isSeen) pieces.at(-1)?.push({ ...project(place), id: ids[i] ?? 0 })
      isDown = isSeen
    }
    return { is, pieces }
  })
}
