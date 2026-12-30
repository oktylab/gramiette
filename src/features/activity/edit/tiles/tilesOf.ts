import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Part, PartIs } from '@/rules/activity/partsOf'

// What somebody reads a stretch of their way as: gone, stood, not known by the phone, or no part of it.
export type TileIs = 'go' | 'stop' | 'guess' | 'out'
export type TileName = 'go' | 'stop' | 'unsure' | 'lost' | 'pause' | 'jump' | 'cut'

export interface Tile extends Stretch {
  is: TileIs
  /** why, where more than one thing is a guess or no part of the way */
  name: TileName
  /** seconds since the start */
  began: number
  ended: number
}

// Seconds: what is shorter is no part that anybody remembers, and goes with the one before it.
const LEAST = 5

type Piece = Pick<Tile, 'name' | 'began' | 'ended'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where one thing ends and the next begins, by the numbers of the places, with both ends of the way. `own`: what the phone
// said itself. What somebody added beside it is a tile of its own, so that it can be taken away again.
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

// From what somebody added to what the phone said, or the other way round.
const isAcross = (before: Part, part: Part, own: Stretch): boolean =>
  (before.from < own.from && part.from >= own.from) || (before.to <= own.to && part.to > own.to)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way as a row of tiles, one between every two borders. Each is what most of its time was: the borders are where the
// person left them, whatever the way is worked out to be again after a correction.
export function tilesOf(parts: Part[], borders: number[], moments: number[]): Tile[] {
  if (borders.length < 2) return []
  // an end that was pulled in leaves a tile of its own there, and one that was added may be gone again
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
// What took the longest.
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

const NAME: Record<PartIs, TileName> = { gone: 'go', stop: 'stop', unsure: 'unsure', straight: 'lost', break: 'pause' }
const KIND: Record<TileName, TileIs> = {
  go: 'go',
  stop: 'stop',
  unsure: 'guess',
  lost: 'guess',
  pause: 'out',
  jump: 'out',
  cut: 'out',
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
// The tile that most of a stretch is, or the nearest one where it is gone.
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
// The one somebody most likely came for: what the phone did not know, else the longest.
export function firstOf(tiles: Tile[]): Tile | null {
  const [longest = null] = [...tiles].sort((one, other) => other.ended - other.began - (one.ended - one.began))
  return tiles.find(({ is }) => is === 'guess') ?? longest
}
