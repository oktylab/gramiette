import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { MAP_HANDLE_PLACES } from '@/frontend/config/map/mapHandles'
import type { MapBendable } from '@/frontend/schemas/map/mapView'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import type { MapDot } from './mapScreenLine'
import { mapApart } from './mapApart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type MapProject = (place: LinePlace) => UiPoint | null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapRoom {
  top: number
  right: number
  bottom: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapHandle extends MapDot {
  before: MapDot | null
  after: MapDot | null
  isNew: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Ends {
  isStart: boolean
  isEnd: boolean
  kept: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const canGo = ({ before, after, isNew }: MapHandle): boolean => !!before && !!after && !isNew

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dotsOf({ line, isStart, isEnd, isGuess, kept }: MapBendable, project: MapProject): MapHandle[] {
  const dots = line.flatMap(({ id, place }): MapDot[] => {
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
export function besideDot(dot: MapHandle, room: MapRoom): UiPoint {
  const [one, other] = [toward(dot, dot.before), toward(dot, dot.after)]
  const { besidePx } = MAP_HANDLE_PLACES
  const inner = { x: one.x + other.x, y: one.y + other.y }
  const long = Math.hypot(inner.x, inner.y)
  const above = one.x > 0 ? { x: one.y, y: -one.x } : { x: -one.y, y: one.x }
  const out = long > MAP_HANDLE_PLACES.bent ? { x: -inner.x / long, y: -inner.y / long } : above
  const sides = [out, { x: -out.x, y: -out.y }].map(({ x, y }) => ({
    x: dot.x + besidePx * x,
    y: dot.y + besidePx * y,
  }))
  return (
    sides.find((side) => isIn(room, side)) ?? {
      x: dot.x + (dot.x < room.right / 2 ? besidePx : -besidePx),
      y: dot.y,
    }
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dotsOn(all: MapDot[], { isStart, isEnd, kept }: Ends): MapHandle[] {
  if (lengthOf(all) < MAP_HANDLE_PLACES.shortPx) return middleOf(all, kept)
  const line = thinned(all, kept)
  const stays = [0, ...line.flatMap(({ id }, i) => (kept.includes(id) ? [i] : [])), line.length - 1]
  const corners = [...new Set(stays)].flatMap((to, k, them) => {
    const from = them[k - 1]
    return from === undefined ? [to] : [...apart(line, cornersOf(line, from, to)).slice(1)]
  })
  const dots = corners.flatMap((i) => line[i] ?? [])
  return dots.flatMap((dot, k): MapHandle[] => {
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
function isIn({ top, right, bottom }: MapRoom, { x, y }: UiPoint): boolean {
  const { edgePx } = MAP_HANDLE_PLACES
  return x > edgePx && x < right - edgePx && y > top && y < bottom - edgePx
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toward(from: UiPoint, to: UiPoint | null): UiPoint {
  if (!to) return { x: 0, y: 0 }
  const far = mapApart(to, from) || 1
  return { x: (to.x - from.x) / far, y: (to.y - from.y) / far }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(all: MapDot[], kept: number[]): MapHandle[] {
  const [before, dot, after] = [all[0], all[all.length >> 1], all.at(-1)]
  return before && dot && after && all.length > 2 ? [{ ...dot, before, after, isNew: !kept.includes(dot.id) }] : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const lengthOf = (line: MapDot[]): number => line.reduce((all, dot, i) => all + mapApart(line[i - 1] ?? dot, dot), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function thinned(line: MapDot[], stays: number[]): MapDot[] {
  const kept: MapDot[] = []
  for (const [i, dot] of line.entries()) {
    const before = kept.at(-1)
    if (!before || i === line.length - 1 || stays.includes(dot.id) || mapApart(before, dot) >= MAP_HANDLE_PLACES.thinPx)
      kept.push(dot)
  }
  return kept
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cornersOf(line: MapDot[], from: number, to: number): number[] {
  const [begin, end] = [line[from], line[to]]
  let [farthest, most]: [number, number] = [-1, MAP_HANDLE_PLACES.cornerPx]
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
function besideLine(dot: MapDot, begin: MapDot, end: MapDot): number {
  const [x, y] = [end.x - begin.x, end.y - begin.y]
  const long = x * x + y * y
  const share = long ? Math.min(1, Math.max(0, ((dot.x - begin.x) * x + (dot.y - begin.y) * y) / long)) : 0
  return Math.hypot(dot.x - begin.x - share * x, dot.y - begin.y - share * y)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function apart(line: MapDot[], corners: number[]): number[] {
  const { apartPx } = MAP_HANDLE_PLACES
  const [first = 0, last = 0] = [corners[0], corners.at(-1)]
  const kept = [first]
  for (const i of corners.slice(1, -1)) {
    const [dot, before, end] = [line[i], line[kept.at(-1) ?? first], line[last]]
    if (dot && before && end && mapApart(before, dot) >= apartPx && mapApart(dot, end) >= apartPx) kept.push(i)
  }
  return [...kept, last]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function halfway(line: MapDot[], from: number, to: number): MapDot | null {
  const part = line.slice(from, to + 1)
  const [begin, end] = [part[0], part.at(-1)]
  const long = lengthOf(part)
  if (!begin || !end || part.length < 3 || long < MAP_HANDLE_PLACES.leastForNewPx) return null
  let gone = 0
  for (const [i, dot] of part.slice(0, -1).entries()) {
    gone += mapApart(part[i - 1] ?? dot, dot)
    if (i && gone >= long / 2) return dot
  }
  return part.at(-2) ?? null
}
