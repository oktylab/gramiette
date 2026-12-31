import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { MAP_STREETS } from '@/frontend/config/map/mapStreets'
import type { MapTileStreet } from './mapStreets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Side {
  street: number
  i: number
  from: UiPoint
  to: UiPoint
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Cut {
  share: number
  dot: UiPoint
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Touch {
  side: Side
  on: Side
  streets: MapTileStreet[]
  isLevel: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapCorners(streets: MapTileStreet[]): MapTileStreet[] {
  const cuts = streets.map(({ dots }) => dots.map((): Cut[] => []))
  for (const [one, other] of pairsOf(streets)) {
    const [a, b] = [streets[one.street], streets[other.street]]
    if (!a || !b) continue
    const isLevel = a.level === b.level
    const isMet = [
      touch(cuts, { side: one, on: other, streets, isLevel }),
      touch(cuts, { side: other, on: one, streets, isLevel }),
    ]
    if (isLevel && !isMet.includes(true)) cross(cuts, one, other)
  }
  return streets.map((street, k) => ({
    ...street,
    dots: street.dots.flatMap((dot, i) => [
      dot,
      ...(cuts[k]?.[i] ?? []).toSorted((one, other) => one.share - other.share).map((cut) => cut.dot),
    ]),
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pairsOf(streets: MapTileStreet[]): [Side, Side][] {
  const cells = new Map<string, Side[]>()
  const pairs: [Side, Side][] = []
  for (const side of sidesOf(streets)) {
    const around = cellsOf(side)
    const beside = new Set(
      around.flatMap((cell) => cells.get(cell) ?? []).filter((other) => other.street !== side.street),
    )
    for (const cell of around) cells.set(cell, [...(cells.get(cell) ?? []), side])
    for (const other of beside) pairs.push([side, other])
  }
  return pairs
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sidesOf(streets: MapTileStreet[]): Side[] {
  return streets.flatMap(({ dots }, street) =>
    dots.slice(0, -1).map((from, i) => ({ street, i, from, to: dots[i + 1] ?? from })),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cellsOf({ from, to }: Side): string[] {
  const [left, right] = [
    Math.min(from.x, to.x) - MAP_STREETS.touchesSteps,
    Math.max(from.x, to.x) + MAP_STREETS.touchesSteps,
  ].map((x) => Math.floor(x / MAP_STREETS.cellSteps))
  const [top, bottom] = [
    Math.min(from.y, to.y) - MAP_STREETS.touchesSteps,
    Math.max(from.y, to.y) + MAP_STREETS.touchesSteps,
  ].map((y) => Math.floor(y / MAP_STREETS.cellSteps))
  const cells: string[] = []
  for (let x = left ?? 0; x <= (right ?? 0); x++)
    for (let y = top ?? 0; y <= (bottom ?? 0); y++) cells.push(`${x},${y}`)
  return cells
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function touch(cuts: Cut[][][], { side, on, streets, isLevel }: Touch): boolean {
  const last = (streets[side.street]?.dots.length ?? 0) - 1
  let isMet = false
  for (const [dot, i] of [
    [side.from, side.i],
    [side.to, side.i + 1],
  ] as const) {
    if (!isLevel && i !== 0 && i !== last) continue
    const { share, off } = nearestOn(on, dot)
    if (off > MAP_STREETS.touchesSteps) continue
    isMet = true
    const isCorner = [on.from, on.to].some((end) => end.x === dot.x && end.y === dot.y)
    if (!isCorner) cuts[on.street]?.[on.i]?.push({ share, dot })
  }
  return isMet
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cross(cuts: Cut[][][], one: Side, other: Side): void {
  const [ax, ay] = [one.to.x - one.from.x, one.to.y - one.from.y]
  const [bx, by] = [other.to.x - other.from.x, other.to.y - other.from.y]
  const turn = ax * by - ay * bx
  if (!turn) return
  const [dx, dy] = [other.from.x - one.from.x, other.from.y - one.from.y]
  const shares = [(dx * by - dy * bx) / turn, (dx * ay - dy * ax) / turn] as const
  if (shares.some((share) => share <= 0 || share >= 1)) return
  const dot = { x: Math.round(one.from.x + ax * shares[0]), y: Math.round(one.from.y + ay * shares[0]) }
  for (const [k, side] of [one, other].entries()) cuts[side.street]?.[side.i]?.push({ share: shares[k] ?? 0, dot })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nearestOn({ from, to }: Side, dot: UiPoint): { share: number; off: number } {
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  const along = ((dot.x - from.x) * dx + (dot.y - from.y) * dy) / (dx * dx + dy * dy || 1)
  const share = Math.max(0, Math.min(1, along))
  return { share, off: Math.hypot(from.x + dx * share - dot.x, from.y + dy * share - dot.y) }
}
