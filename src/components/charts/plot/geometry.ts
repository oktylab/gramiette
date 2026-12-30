import { textWidth } from './textWidth'
import type { ValueAxis } from './valueAxis'

const ABOVE = 0.6

const BELOW = 1.7

const GAP_PX = 8

const FEWEST_LETTERS = 5

export interface Geometry {
  x: (i: number) => number
  y: (value: number) => number
  slot: number
  left: number
  right: number
  top: number
  bottom: number
  font: number
}

interface Frame {
  width: number
  height: number
  font: number
  count: number
  axis: ValueAxis
  names: string[]
}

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
