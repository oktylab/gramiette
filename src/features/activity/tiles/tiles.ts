import type { ActivityKind, Fixes } from '@/domain/activity'
import type { MessageKey } from '@/i18n'
import type { Stretch } from '@/map/mapView'
import type { Part, PartIs } from '@/rules/activity/parts/Judge'

const LEAST = 5

const NAME: Record<PartIs, TileName> = {
  gone: 'go',
  stop: 'stop',
  unsure: 'unsure',
  straight: 'lost',
  break: 'pause',
}

const KIND: Record<TileName, TileIs> = {
  go: 'go',
  stop: 'stop',
  unsure: 'guess',
  lost: 'guess',
  pause: 'out',
  jump: 'out',
  cut: 'out',
}

export type Side = 'from' | 'to'

export type Choice = Exclude<TileIs, 'guess'>

export interface Tile extends Stretch {
  is: TileIs
  name: TileName
  began: number
  ended: number
}

type Piece = Pick<Tile, 'name' | 'began' | 'ended'>

export const ownOf = ({ t, room = 0 }: Pick<Fixes, 't' | 'room'>): Stretch => ({ from: room - 1, to: t.length - room })

export const choiceOf = ({ is, name }: Pick<Tile, 'is' | 'name'>): Choice | null =>
  is === 'guess' || name === 'pause' || name === 'jump' ? null : is

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function movedTo(borders: number[], before: Stretch, { from, to }: Stretch): number[] {
  const outside = borders.filter((id) => (id < before.from && id < from) || (id > before.to && id > to))
  return [...new Set([...outside, from, to])].sort((one, other) => one - other)
}

export const tileName = (name: TileName, kind: ActivityKind): MessageKey =>
  name === 'go' ? `act.kind.${kind}` : `act.edit.${name}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bordersOf(parts: Part[], own: Stretch): number[] {
  const [first, last] = [parts[0], parts.at(-1)]
  if (!first || !last) return []
  const inside: number[] = []
  let before: Part | null = null
  for (const part of parts) {
    if (part.ended - part.began < LEAST) continue
    const isSame = before && kindOf(before) === kindOf(part) && !isAcross(before, part, own)
    if (before && !isSame) inside.push(part.from)
    before = part
  }
  return [first.from, ...inside, last.to]
}

const isAcross = (before: Part, part: Part, own: Stretch): boolean =>
  (before.from < own.from && part.from >= own.from) || (before.to <= own.to && part.to > own.to)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tilesOf(parts: Part[], borders: number[], moments: number[]): Tile[] {
  if (borders.length < 2) return []
  const [first = 0, last = 0] = [parts[0]?.from, parts.at(-1)?.to]
  const inside = [first, ...borders.filter((id) => id > first && id < last), last]
  return inside.slice(1).map((to, i) => {
    const from = inside[i] ?? 0
    const [began = 0, ended = 0] = [moments[from], moments[to]]
    const pieces = parts.map((part): Piece => ({
      name: nameOf(part),
      began: Math.max(began, part.began),
      ended: Math.min(ended, part.ended),
    }))
    const is = mostOf(pieces, ({ name }) => KIND[name]) ?? 'guess'
    const name = mostOf(
      pieces.filter((piece) => KIND[piece.name] === is),
      (piece) => piece.name,
    )
    return { is, name: name ?? 'unsure', from, to, began, ended }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mostOf<T>(pieces: Piece[], what: (piece: Piece) => T): T | null {
  const took = new Map<T, number>()
  for (const piece of pieces) {
    const seconds = piece.ended - piece.began
    if (seconds > 0) took.set(what(piece), (took.get(what(piece)) ?? 0) + seconds)
  }
  let [best, most]: [T | null, number] = [null, 0]
  for (const [one, seconds] of took) if (seconds > most) [best, most] = [one, seconds]
  return best
}

const kindOf = (part: Part): TileIs => KIND[nameOf(part)]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nameOf({ is, isSaid, isJump }: Part): TileName {
  if (is === 'straight' && isSaid) return 'go'
  if (is === 'break' && isSaid) return 'cut'
  if (is === 'break' && isJump) return 'jump'
  return NAME[is]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tileAt(tiles: Tile[], { from, to }: Stretch): Tile | null {
  let [best, most]: [Tile | null, number] = [null, -Infinity]
  for (const tile of tiles) {
    const shared = Math.min(to, tile.to) - Math.max(from, tile.from)
    if (shared > most) [best, most] = [tile, shared]
  }
  return best
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function firstOf(tiles: Tile[]): Tile | null {
  const [longest = null] = [...tiles].sort((one, other) => other.ended - other.began - (one.ended - one.began))
  return tiles.find(({ is }) => is === 'guess') ?? longest
}

type TileIs = 'go' | 'stop' | 'guess' | 'out'

type TileName = 'go' | 'stop' | 'unsure' | 'lost' | 'pause' | 'jump' | 'cut'
