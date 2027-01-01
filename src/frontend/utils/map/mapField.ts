import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { MAP_UNSURE } from '@/frontend/config/map/mapUnsure'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapRound extends UiPoint {
  r: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapField {
  values: Float32Array
  wide: number
  high: number
  cell: number
  left: number
  top: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapField(rounds: MapRound[], melt: number): MapField {
  const least = Math.min(...rounds.map(({ r }) => r))
  const room = least * 1.1
  const left = Math.min(...rounds.map(({ x, r }) => x - r)) - room
  const top = Math.min(...rounds.map(({ y, r }) => y - r)) - room
  const right = Math.max(...rounds.map(({ x, r }) => x + r)) + room
  const bottom = Math.max(...rounds.map(({ y, r }) => y + r)) + room
  const cell = Math.max(
    least * MAP_UNSURE.cellOfRadius,
    Math.sqrt(((right - left) * (bottom - top)) / MAP_UNSURE.mostCells),
  )
  const [wide, high] = [Math.ceil((right - left) / cell) + 1, Math.ceil((bottom - top) / cell) + 1]
  const values = new Float32Array(wide * high)
  for (let i = 0; i < values.length; i++) {
    const [x, y] = [left + (i % wide) * cell, top + Math.floor(i / wide) * cell]
    let nearest = Infinity
    for (const round of rounds)
      nearest = Math.min(nearest, Math.sqrt((x - round.x) ** 2 + (y - round.y) ** 2) - round.r)
    values[i] = nearest
  }
  const over = Math.round((least * MAP_UNSURE.evenShare * melt) / cell)
  const field = { values, wide, high, cell, left, top }
  for (const by of [1, wide, 1, wide]) even(field, by, over)
  const drawnIn = (over * (over + 1) * cell ** 2) / (3 * least)
  for (let i = 0; i < values.length; i++) values[i] = (values[i] ?? 0) - drawnIn
  return field
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function even({ values, wide, high }: MapField, by: number, over: number): void {
  const [lines, long, step] = by === 1 ? [high, wide, wide] : [wide, high, 1]
  const line = new Float32Array(long)
  const at = (k: number): number => line[Math.min(long - 1, Math.max(0, k))] ?? 0
  for (let i = 0; i < lines; i++) {
    for (let k = 0; k < long; k++) line[k] = values[i * step + k * by] ?? 0
    let sum = 0
    for (let near = -over; near <= over; near++) sum += at(near)
    for (let k = 0; k < long; k++) {
      values[i * step + k * by] = sum / (2 * over + 1)
      sum += at(k + over + 1) - at(k - over)
    }
  }
}
