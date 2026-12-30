import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { DOT, drawDot } from '@/features/activity/map/way/dot'
import type { Place } from '@/rules/activity/distance'
import { wordsBeside } from './wordsBeside'

// Something that happened at one place of the way.
export interface Mark {
  is: 'start' | 'end' | 'stop'
  place: Place
  /** its number among the places of the phone */
  id: number
  /** how long somebody stood there; null where that is only told once it is tapped */
  text: string | null
  /** seconds */
  took: number
}

export interface MarkBox {
  id: number
  x: number
  y: number
  width: number
  height: number
}

export interface Shown {
  ink: MapInk
  fine: MapFine
  /** px of the line */
  width: number
  hasWords: boolean
  isLoud: (mark: Mark) => boolean
  at: (place: Place) => { x: number; y: number } | null
  hasDots: boolean
  /** px of the way, which words keep off */
  line: { x: number; y: number }[]
}

// px of the disc where somebody stood for half a minute and for an hour.
const STOOD = { least: 5.5, most: 12, after: 3600 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line begins with a small dot and ends with a large one, both of its own colour there, and where somebody stood it has a
// yellow one, larger the longer it was. Answers where each lies, for a finger.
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
    if (shown.hasDots) drawDot(pen, at, isLoud ? color : ink.wayQuiet, radius)
    if (mark.text && isLoud && shown.hasWords) words.push({ ...box, text: mark.text })
  }
  // the longest first, so that it is the one that keeps its words where there is little room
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
