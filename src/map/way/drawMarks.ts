import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { Mark } from '@/map/mapView'
import { DOT, drawDot } from '@/map/pen/pen'
import type { Place } from '@/rules/activity/line/line'

const STOOD = { least: 5.5, most: 12, after: 3600 }

const LETTERS = 14.5

const HIGH = 18

const APART = 6

const EDGE = 3.5

export interface MarkBox {
  id: number
  x: number
  y: number
  width: number
  height: number
}

interface Shown {
  ink: MapInk
  fine: MapFine
  width: number
  hasWords: boolean
  isLoud: (mark: Mark) => boolean
  at: (place: Place) => { x: number; y: number } | null
  line: { x: number; y: number }[]
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

interface Around {
  ink: MapInk
  others: Box[]
  line: { x: number; y: number }[]
  size: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawMarks(pen: CanvasRenderingContext2D, marks: Mark[], shown: Shown): MarkBox[] {
  const { ink } = shown
  const boxes: MarkBox[] = []
  const words: (MarkBox & { text: string })[] = []
  for (const mark of [...marks].sort((one, other) => Number(one.is === 'end') - Number(other.is === 'end'))) {
    const at = shown.at(mark.place)
    if (!at) continue
    const isLoud = shown.isLoud(mark)
    const { radius, color } = lookOf(mark, shown)
    const box = { id: mark.id, ...at, width: 2 * radius, height: 2 * radius }
    boxes.push(box)
    drawDot(pen, at, isLoud ? color : ink.wayQuiet, radius)
    if (mark.text && isLoud && shown.hasWords) words.push({ ...box, text: mark.text })
  }
  words.sort((one, other) => tookOf(marks, other.id) - tookOf(marks, one.id))
  wordsBeside(pen, words, { ink, others: boxes, line: shown.line, size: shown.fine.stopWords / 100 })
  return boxes
}

const tookOf = (marks: Mark[], id: number): number => marks.find((mark) => mark.id === id)?.took ?? 0

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lookOf({ is, took }: Mark, { ink, fine, width }: Shown): { radius: number; color: string } {
  if (is === 'start') return { radius: ((width / 2 + 2.5) * fine.startSize) / 100, color: ink.along[0] }
  if (is === 'end') return { radius: (DOT * fine.endSize) / 100, color: ink.along[2] }
  const share = Math.min(1, Math.log1p(took / 30) / Math.log1p(STOOD.after / 30))
  const grown = ((STOOD.most - STOOD.least) * share * fine.stopGrow) / 100
  return { radius: ((STOOD.least + grown) * fine.stopSize) / 100, color: ink.stop }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordsBeside(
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
