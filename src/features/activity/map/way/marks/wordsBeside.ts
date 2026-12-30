import type { MapInk } from '@/config/map'

interface Box {
  x: number
  y: number
  width: number
  height: number
}

interface Around {
  ink: MapInk
  /** what lies there already */
  others: Box[]
  line: { x: number; y: number }[]
  /** 1 as they are for everybody */
  size: number
}

// px
const LETTERS = 14.5
const HIGH = 18
const APART = 6
const EDGE = 3.5

// Written as the map writes its names, on the side where the least of the way lies. What finds no room is left out: a tap
// tells it.
export function wordsBeside(
  pen: CanvasRenderingContext2D,
  words: (Box & { text: string })[],
  { ink, others, line, size }: Around,
): void {
  pen.save()
  pen.font = `620 ${LETTERS * size}px 'Hanken', system-ui, sans-serif`
  pen.textBaseline = 'middle'
  pen.textAlign = 'center'
  pen.lineJoin = 'round'
  const taken = [...others]
  for (const { text, x, y, width: wide, height: high } of words) {
    const width = pen.measureText(text).width
    const [aside, over] = [(wide + width) / 2 + APART, (high + HIGH * size) / 2 + APART - 2]
    const sides = [
      [aside, 0],
      [-aside, 0],
      [0, -over],
      [0, over],
    ].map(([right = 0, down = 0]) => ({ x: x + right, y: y + down, width, height: HIGH * size }))
    const free = sides.filter((box) => taken.every((other) => (other.x === x && other.y === y) || !isOver(box, other)))
    const [best] = free
      .map((box) => ({ box, hidden: line.filter((dot) => isOver(box, { ...dot, width: 0, height: 0 })).length }))
      .sort((one, other) => one.hidden - other.hidden)
    if (!best) continue
    taken.push(best.box)
    pen.strokeStyle = ink.halo
    pen.lineWidth = EDGE
    pen.strokeText(text, best.box.x, best.box.y + 1)
    pen.fillStyle = ink.way
    pen.fillText(text, best.box.x, best.box.y + 1)
  }
  pen.restore()
}

const isOver = (one: Box, other: Box): boolean =>
  Math.abs(one.x - other.x) < (one.width + other.width) / 2 + 2 &&
  Math.abs(one.y - other.y) < (one.height + other.height) / 2 + 2
