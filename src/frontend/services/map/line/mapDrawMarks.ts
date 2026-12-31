import type { UiPoint, UiSize } from '@/frontend/schemas/uiShapes'
import type { MapInk } from '@/frontend/config/map/map'
import { MAP_DOT, MAP_STOP, MAP_WORDS } from '@/frontend/config/map/mapMarks'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import type { MapFine } from '@/frontend/config/map/mapFine'
import type { MapMark } from '@/frontend/schemas/map/mapView'
import { drawDot } from '@/frontend/services/map/line/mapPen'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Box = UiPoint & UiSize

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapMarkBox extends Box {
  id: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Shown {
  ink: MapInk
  fine: MapFine
  width: number
  hasWords: boolean
  isLoud: (mark: MapMark) => boolean
  at: (place: LinePlace) => UiPoint | null
  line: UiPoint[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Around {
  ink: MapInk
  others: Box[]
  line: UiPoint[]
  size: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapDrawMarks(pen: CanvasRenderingContext2D, marks: MapMark[], shown: Shown): MapMarkBox[] {
  const { ink } = shown
  const boxes: MapMarkBox[] = []
  const words: (MapMarkBox & { text: string })[] = []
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const tookOf = (marks: MapMark[], id: number): number => marks.find((mark) => mark.id === id)?.took ?? 0

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lookOf({ is, took }: MapMark, { ink, fine, width }: Shown): { radius: number; color: string } {
  if (is === 'start') return { radius: ((width / 2 + 2.5) * fine.startSize) / 100, color: ink.along[0] }
  if (is === 'end') return { radius: (MAP_DOT.radiusPx * fine.endSize) / 100, color: ink.along[2] }
  const { leastPx, mostPx, mostAfterS } = MAP_STOP
  const share = Math.min(1, Math.log1p(took / 30) / Math.log1p(mostAfterS / 30))
  const grown = ((mostPx - leastPx) * share * fine.stopGrow) / 100
  return { radius: ((leastPx + grown) * fine.stopSize) / 100, color: ink.stop }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordsBeside(
  pen: CanvasRenderingContext2D,
  words: (Box & { text: string })[],
  { ink, others, line, size }: Around,
): void {
  pen.save()
  pen.font = `620 ${MAP_WORDS.sizePx * size}px '${MAP_STYLE.font}', system-ui, sans-serif`
  pen.textBaseline = 'middle'
  pen.textAlign = 'center'
  pen.lineJoin = 'round'
  const { highPx, apartPx } = MAP_WORDS
  const taken = [...others]
  for (const { text, x, y, width: wide, height: high } of words) {
    const width = pen.measureText(text).width
    const [aside, over] = [(wide + width) / 2 + apartPx, (high + highPx * size) / 2 + apartPx - 2]
    const sides = [
      [aside, 0],
      [-aside, 0],
      [0, -over],
      [0, over],
    ].map(([right = 0, down = 0]) => ({ x: x + right, y: y + down, width, height: highPx * size }))
    const free = sides.filter((box) => taken.every((other) => (other.x === x && other.y === y) || !isOver(box, other)))
    const [best] = free
      .map((box) => ({ box, hidden: line.filter((dot) => isOver(box, { ...dot, width: 0, height: 0 })).length }))
      .sort((one, other) => one.hidden - other.hidden)
    if (!best) continue
    taken.push(best.box)
    pen.strokeStyle = ink.halo
    pen.lineWidth = MAP_WORDS.edgePx
    pen.strokeText(text, best.box.x, best.box.y + 1)
    pen.fillStyle = ink.way
    pen.fillText(text, best.box.x, best.box.y + 1)
  }
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isOver = (one: Box, other: Box): boolean =>
  Math.abs(one.x - other.x) < (one.width + other.width) / 2 + 2 &&
  Math.abs(one.y - other.y) < (one.height + other.height) / 2 + 2
