export const WALL = 7

export const RIM = 5

const SAME_M = 0.05

const STRAIGHT = 0.09

const SPIKE = 3.05

const SHARE = 0.4

export interface Box {
  west: number
  east: number
  north: number
  south: number
}

export interface Point {
  x: number
  y: number
}

export interface Roundness {
  corner: number
  edge: number
  pieces: number
}

export const longOf = (x: number, y: number): number => Math.sqrt(x * x + y * y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function cleaned(ring: number[]): number[] {
  const left = [...ring]
  let i = 0
  while (i < left.length && left.length > 4) {
    if (!isNeedless(left, i)) {
      i += 2
      continue
    }
    const isLast = i === left.length - 2
    left.splice(i, 2)
    i = isLast ? 0 : Math.max(0, i - 2)
  }
  return left
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isNeedless(ring: number[], i: number): boolean {
  const { length } = ring
  const [before, after] = [i ? i - 2 : length - 2, i + 2 < length ? i + 2 : 0]
  const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
  const [fromX, fromY] = [ring[before] ?? 0, ring[before + 1] ?? 0]
  const [toX, toY] = [ring[after] ?? 0, ring[after + 1] ?? 0]
  const long = longOf(toX - fromX, toY - fromY)
  if (longOf(x - fromX, y - fromY) < SAME_M || long < SAME_M) return true
  return Math.abs((toX - fromX) * (fromY - y) - (fromX - x) * (toY - fromY)) / long < SAME_M
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function areaOf(ring: number[]): number {
  const { length } = ring
  let sum = 0
  for (let i = 0; i < length; i += 2) {
    const next = i + 2 < length ? i + 2 : 0
    sum += (ring[i] ?? 0) * (ring[next + 1] ?? 0) - (ring[next] ?? 0) * (ring[i + 1] ?? 0)
  }
  return sum / 2
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wallsOf(ring: number[], isBack: boolean, across: number): number[] {
  const { length } = ring
  const walls: number[] = []
  for (let j = 0; j < length; j += 2) {
    const i = isBack ? length - 2 - j : j
    const step = isBack ? length - 2 : 2
    const next = (i + step) % length
    const [x, y, toX, toY] = [ring[i] ?? 0, ring[i + 1] ?? 0, ring[next] ?? 0, ring[next + 1] ?? 0]
    const long = longOf(toX - x, toY - y)
    const isCut = isBeyond(x, toX, across) || isBeyond(y, toY, across)
    walls.push(x, y, (toX - x) / long, (toY - y) / long, long, 0, isCut ? 1 : 0)
  }
  let come = walls.length - WALL
  for (let go = 0; go < walls.length; go += WALL) {
    const [east, south] = [walls[come + 2] ?? 0, walls[come + 3] ?? 0]
    const [nextEast, nextSouth] = [walls[go + 2] ?? 0, walls[go + 3] ?? 0]
    walls[go + 5] = Math.atan2(east * nextSouth - south * nextEast, east * nextEast + south * nextSouth)
    come = go
  }
  return walls
}

export const isBeyond = (from: number, to: number, across: number): boolean =>
  Math.abs(from - to) < 0.01 && (from < 0 || from > across)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function rounded(walls: number[], by: Roundness, rims: number[]): void {
  let come = walls.length - WALL
  for (let go = 0; go < walls.length; go += WALL) {
    addCorner(walls, { come, go }, by, rims)
    come = go
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addCorner(walls: number[], { come, go }: { come: number; go: number }, by: Roundness, rims: number[]): void {
  const [x, y, turn] = [walls[go] ?? 0, walls[go + 1] ?? 0, walls[go + 5] ?? 0]
  const [east, south] = [walls[come + 2] ?? 0, walls[come + 3] ?? 0]
  const isEnd = walls[come + 6] === 1 || walls[go + 6] === 1
  if (Math.abs(turn) < STRAIGHT) {
    const [cos, sin] = [Math.cos(turn / 2), Math.sin(turn / 2)]
    rims.push(x, y, south * cos + east * sin, south * sin - east * cos, isEnd ? 0 : by.edge)
    return
  }
  if (isEnd || !by.pieces) {
    rims.push(x, y, south, -east, 0, x, y, walls[go + 3] ?? 0, -(walls[go + 2] ?? 0), 0)
    return
  }
  addArc(walls, { come, go }, by, rims)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addArc(walls: number[], { come, go }: { come: number; go: number }, by: Roundness, rims: number[]): void {
  const [x, y, turn] = [walls[go] ?? 0, walls[go + 1] ?? 0, walls[go + 5] ?? 0]
  const [east, south, long] = [walls[come + 2] ?? 0, walls[come + 3] ?? 0, walls[come + 4] ?? 0]
  const [nextEast, nextSouth, nextLong] = [walls[go + 2] ?? 0, walls[go + 3] ?? 0, walls[go + 4] ?? 0]
  const side = Math.sign(turn)
  const half = Math.tan(Math.min(Math.abs(turn), SPIKE) / 2)
  const wanted = (side > 0 ? by.corner : by.corner / 2) * half
  const taken = Math.min(wanted, SHARE * long, SHARE * nextLong, 2 * by.corner)
  const radius = (taken / half) * side
  const middleX = x - east * taken - south * radius
  const middleY = y - south * taken + east * radius
  const back = side > 0 ? Math.min(by.edge, radius) : by.edge
  const pieces = Math.max(1, Math.round((by.pieces * Math.abs(turn)) / (Math.PI / 2)))
  rims.push(middleX + south * radius, middleY - east * radius, south, -east, back)
  for (let j = 1; j < pieces; j++) {
    const [cos, sin] = [Math.cos((turn * j) / pieces), Math.sin((turn * j) / pieces)]
    const [outEast, outSouth] = [south * cos + east * sin, south * sin - east * cos]
    rims.push(middleX + outEast * radius, middleY + outSouth * radius, outEast, outSouth, back)
  }
  rims.push(middleX + nextSouth * radius, middleY - nextEast * radius, nextSouth, -nextEast, back)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function boxOf(ring: number[]): Box {
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity }
  for (let i = 0; i < ring.length; i += WALL) {
    const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
    box.west = Math.min(box.west, x)
    box.east = Math.max(box.east, x)
    box.north = Math.min(box.north, y)
    box.south = Math.max(box.south, y)
  }
  return box
}
