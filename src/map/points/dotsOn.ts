import type { Bendable } from '@/map/mapView'
import type { Dot } from '@/map/pen/strokes'
import type { Point } from './drawHandles'
import type { Project } from './Handles'

const BESIDE_FAR = 36

const EDGE = 26

const BENT = 0.3

const CORNER = 5

const APART = 40

const DOTS_FAR = 64

const SHORT = 40

const THIN = 3

export interface Room {
  top: number
  right: number
  bottom: number
}

export interface Handle extends Dot {
  before: Dot | null
  after: Dot | null
  isNew: boolean
}

interface Ends {
  isStart: boolean
  isEnd: boolean
  kept: number[]
}

export const canGo = ({ before, after, isNew }: Handle): boolean => !!before && !!after && !isNew

export const farOf = (one: Point, other: Point): number => Math.hypot(one.x - other.x, one.y - other.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dotsOf({ line, isStart, isEnd, isGuess, kept }: Bendable, project: Project): Handle[] {
  const dots = line.flatMap(({ id, place }): Dot[] => {
    const at = project(place)
    return at ? [{ id, x: at.x, y: at.y }] : []
  })
  if (!isGuess) return dotsOn(dots, { isStart, isEnd, kept })
  const [first, last, middle] = [dots[0], dots.at(-1), dots[dots.length >> 1]]
  if (!first || !last || !middle || dots.length < 3) return []
  if (isStart) return [{ ...first, before: null, after: last, isNew: false }]
  if (isEnd) return [{ ...last, before: first, after: null, isNew: false }]
  return [{ ...middle, before: first, after: last, isNew: true }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function besideDot(dot: Handle, room: Room): Point {
  const [one, other] = [toward(dot, dot.before), toward(dot, dot.after)]
  const inner = { x: one.x + other.x, y: one.y + other.y }
  const long = Math.hypot(inner.x, inner.y)
  const above = one.x > 0 ? { x: one.y, y: -one.x } : { x: -one.y, y: one.x }
  const out = long > BENT ? { x: -inner.x / long, y: -inner.y / long } : above
  const sides = [out, { x: -out.x, y: -out.y }].map(({ x, y }) => ({
    x: dot.x + BESIDE_FAR * x,
    y: dot.y + BESIDE_FAR * y,
  }))
  return (
    sides.find((side) => isIn(room, side)) ?? {
      x: dot.x + (dot.x < room.right / 2 ? BESIDE_FAR : -BESIDE_FAR),
      y: dot.y,
    }
  )
}

const isIn = ({ top, right, bottom }: Room, { x, y }: Point): boolean =>
  x > EDGE && x < right - EDGE && y > top && y < bottom - EDGE

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toward(from: Point, to: Point | null): Point {
  if (!to) return { x: 0, y: 0 }
  const far = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: (to.x - from.x) / far, y: (to.y - from.y) / far }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function middleOf(all: Dot[], kept: number[]): Handle[] {
  const [before, dot, after] = [all[0], all[all.length >> 1], all.at(-1)]
  return before && dot && after && all.length > 2 ? [{ ...dot, before, after, isNew: !kept.includes(dot.id) }] : []
}

const between = (one: Dot, other: Dot): number => Math.hypot(one.x - other.x, one.y - other.y)

const lengthOf = (line: Dot[]): number => line.reduce((all, dot, i) => all + between(line[i - 1] ?? dot, dot), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function halfway(line: Dot[], from: number, to: number): Dot | null {
  const part = line.slice(from, to + 1)
  const [begin, end] = [part[0], part.at(-1)]
  const long = lengthOf(part)
  if (!begin || !end || part.length < 3 || long < DOTS_FAR) return null
  let gone = 0
  for (const [i, dot] of part.slice(0, -1).entries()) {
    gone += between(part[i - 1] ?? dot, dot)
    if (i && gone >= long / 2) return dot
  }
  return part.at(-2) ?? null
}
