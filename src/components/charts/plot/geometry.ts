import type { ValueAxis } from './valueAxis'

// Where things are in a chart, in px.
export interface Geometry {
  x: (i: number) => number
  y: (value: number) => number
  /** the width of one day or column */
  slot: number
  left: number
  right: number
  top: number
  bottom: number
  /** the size of the small text */
  font: number
}

interface Frame {
  width: number
  height: number
  font: number
  /** how many days or columns there are */
  count: number
  axis: ValueAxis
  /** the names of the value axis, on the right */
  names: string[]
}

// Of the text size: how wide a letter is, how much room is above the plot and below it.
const LETTER = 0.56
const ABOVE = 0.6
const BELOW = 1.7
const GAP_PX = 8
// As wide as "2,000", so that charts below each other end at the same place.
const FEWEST_LETTERS = 5

export const textWidth = (letters: number, font: number): number => letters * font * LETTER

export function geometryOf({ width, height, font, count, axis, names }: Frame): Geometry {
  const letters = Math.max(FEWEST_LETTERS, ...names.map((name) => name.length))
  const [left, right] = [0, Math.max(1, width - Math.ceil(textWidth(letters, font)) - GAP_PX)]
  const [top, bottom] = [font * ABOVE, height - font * BELOW]
  const slot = (right - left) / Math.max(1, count)
  const perUnit = (bottom - top) / (axis.max - axis.min || 1)
  return {
    x: (i) => left + (i + 1 / 2) * slot,
    y: (value) => bottom - (value - axis.min) * perUnit,
    slot,
    left,
    right,
    top,
    bottom,
    font,
  }
}
