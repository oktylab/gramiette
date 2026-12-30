import type { Dot } from '@/features/activity/map/way/lines/screenLines'

// A dot that can be pulled, and the ones beside it, which stay: null at an end of the way.
export interface Handle extends Dot {
  before: Dot | null
  after: Dot | null
  /** there is no dot yet: one comes where it is pulled or tapped */
  isNew: boolean
}

interface Ends {
  isStart: boolean
  isEnd: boolean
  /** the numbers of those that somebody put there: they are seen from far too */
  kept: number[]
}

// px: how far beside a straight line a corner has to be to get a dot, how near two dots can be for a finger, and how far
// apart for a new one between them
const CORNER = 5
const APART = 40
const FAR = 64
// A line shorter than this on the screen has room for one dot.
const SHORT = 40
const THIN = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The few places of a line by which it can be bent: its corners, and what somebody put there. The more it is brought near, the
// more of them there are. Its own two ends stay where the next stretch begins, unless the way begins or ends there. Between
// two of them a new one can be made.
export function dotsOn(all: Dot[], { isStart, isEnd, kept }: Ends): Handle[] {
  if (lengthOf(all) < SHORT) return middleOf(all, kept)
  const line = thinned(all, kept)
  const stays = [0, ...line.flatMap(({ id }, i) => (kept.includes(id) ? [i] : [])), line.length - 1]
  const corners = [...new Set(stays)].flatMap((to, k, them) => {
    const from = them[k - 1]
    return from === undefined ? [to] : [...apart(line, cornersOf(line, from, to)).slice(1)]
  })
  const dots = corners.flatMap((i) => line[i] ?? [])
  return dots.flatMap((dot, k): Handle[] => {
    const [before, after] = [dots[k - 1] ?? null, dots[k + 1] ?? null]
    const isFixed = (!k && !isStart) || (k === dots.length - 1 && !isEnd)
    const own = isFixed ? [] : [{ ...dot, before, after, isNew: false }]
    const [from, to] = [corners[k] ?? 0, corners[k + 1]]
    const between = to === undefined ? null : halfway(line, from, to)
    return between && after ? [...own, { ...between, before: dot, after, isNew: true }] : own
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Out of a stop that was a walk the line is pulled to where that went.
function middleOf(all: Dot[], kept: number[]): Handle[] {
  const [before, dot, after] = [all[0], all[all.length >> 1], all.at(-1)]
  return before && dot && after && all.length > 2 ? [{ ...dot, before, after, isNew: !kept.includes(dot.id) }] : []
}

const between = (one: Dot, other: Dot): number => Math.hypot(one.x - other.x, one.y - other.y)
const lengthOf = (line: Dot[]): number => line.reduce((all, dot, i) => all + between(line[i - 1] ?? dot, dot), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A long way seen from far has many places on one px.
function thinned(line: Dot[], stays: number[]): Dot[] {
  const kept: Dot[] = []
  for (const [i, dot] of line.entries()) {
    const before = kept.at(-1)
    if (!before || i === line.length - 1 || stays.includes(dot.id) || between(before, dot) >= THIN) kept.push(dot)
  }
  return kept
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The numbers of the places that a line with few of them has to go through, both ends included.
function cornersOf(line: Dot[], from: number, to: number): number[] {
  const [begin, end] = [line[from], line[to]]
  let [farthest, most] = [-1, CORNER]
  for (let i = from + 1; i < to; i++) {
    const dot = line[i]
    const off = begin && end && dot ? besideLine(dot, begin, end) : 0
    if (off > most) [farthest, most] = [i, off]
  }
  if (farthest < 0) return [from, to]
  return [...cornersOf(line, from, farthest), ...cornersOf(line, farthest, to).slice(1)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function besideLine(dot: Dot, begin: Dot, end: Dot): number {
  const [x, y] = [end.x - begin.x, end.y - begin.y]
  const long = x * x + y * y
  const share = long ? Math.min(1, Math.max(0, ((dot.x - begin.x) * x + (dot.y - begin.y) * y) / long)) : 0
  return Math.hypot(dot.x - begin.x - share * x, dot.y - begin.y - share * y)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without those a finger could not tell from the one before.
function apart(line: Dot[], corners: number[]): number[] {
  const [first = 0, last = 0] = [corners[0], corners.at(-1)]
  const kept = [first]
  for (const i of corners.slice(1, -1)) {
    const [dot, before, end] = [line[i], line[kept.at(-1) ?? first], line[last]]
    if (dot && before && end && between(before, dot) >= APART && between(dot, end) >= APART) kept.push(i)
  }
  return [...kept, last]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The place in the middle of the line between two dots; null where a finger would take one of them instead.
function halfway(line: Dot[], from: number, to: number): Dot | null {
  const part = line.slice(from, to + 1)
  const [begin, end] = [part[0], part.at(-1)]
  const long = lengthOf(part)
  if (!begin || !end || part.length < 3 || long < FAR) return null
  let gone = 0
  for (const [i, dot] of part.slice(0, -1).entries()) {
    gone += between(part[i - 1] ?? dot, dot)
    if (i && gone >= long / 2) return dot
  }
  return part.at(-2) ?? null
}
