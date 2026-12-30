import { LIVE, PARTS, TRACK } from '@/config/activity'
import type { Correction, Fixes, StretchIs, Track } from '@/domain/activity'
import { median } from '@/domain/numbers'
import { metresBetween, type Place } from './distance'
import { farJumps } from './farJumps'
import { endsOf } from './endsOf'
import { joined } from './joined'
import { momentsOf } from './momentsOf'
import { NOT_SAID, type Said, saidOf } from './saidOf'
import { isDrawnOver, isInto, sureGap } from './sure'
import { surePlaces } from './trackOf'
import type { Way } from './wayOf'

// `unsure`: the phone said a place, but might be far off. `straight`: it said none, or the person took them out, and all that
// is known are both ends.
export type PartIs = StretchIs | 'unsure'

export interface Part {
  is: PartIs
  /** the first and the last of its places among those of the phone. The next part begins where this one ends */
  from: number
  to: number
  /** seconds since the start */
  began: number
  ended: number
  /** the person said so */
  isSaid: boolean
  /** a break that nobody made: the signal went on somewhere else */
  isJump: boolean
  /** what is drawn, and the number of each place */
  places: Place[]
  ids: number[]
  /** where the phone said it was meanwhile, and nobody can have been */
  strays: Place[]
  /** metres somebody may have been off, where the phone was not sure, and the same at each place; 0 on the line */
  doubtM: number
  doubts: number[]
  /** the places of the line it goes over, both included; null where the line has none of it */
  steps: [number, number] | null
}

type Piece = Pick<Part, 'is' | 'from' | 'to'> & Partial<Part>

const NOTHING = { isSaid: false, isJump: false, places: [], ids: [], strays: [], doubtM: 0, doubts: [], steps: null }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way from its first second to its last, one part after the other: what was gone, where somebody stood, and what is only
// guessed. The same while it is recorded and years later, because it is worked out from what the phone said.
export function partsOf(
  fixes: Fixes,
  way: Pick<Way, 'track' | 'at' | 'jumps'>,
  corrections: Correction[] = [],
): Part[] {
  const { track, at } = way
  const jumps = track ? farJumps(fixes, track, way) : []
  const said = saidOf(fixes, corrections)
  const [begin, last] = endsOf(fixes, said)
  if (!track || last <= begin) return []
  const judge = new Judge(fixes, { track, jumps }, said)
  const moments = momentsOf(fixes, corrections)
  const [first = begin, end = last] = [at[0], at.at(-1)]
  const inner = at.flatMap((to, step) => (step ? judge.between(at[step - 1] ?? 0, to, step) : []))
  const placeOf = (i: number): Place => ({ lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 })
  const pieces = [...judge.loose(begin, first, null), ...inner, ...judge.loose(end, last, at.length - 1)]
  const parts = pieces.map((piece): Part => {
    const [began = 0, ended = 0] = [moments[piece.from], moments[piece.to]]
    return { ...NOTHING, began, ended, ...piece }
  })
  return joined(parts).map((part) => ({
    ...part,
    strays: jumps.filter((i) => i > part.from && i < part.to).map(placeOf),
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Judge {
  private readonly fixes: Fixes
  private readonly track: Track
  private readonly all: Said
  private readonly said: Said['is']
  private readonly isVague: boolean[]
  private readonly jumps: Set<number>
  private readonly breaks: Set<number>

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(fixes: Fixes, { track, jumps }: Pick<Way, 'track' | 'jumps'>, said: Said) {
    if (!track) throw new Error('a way without a line has no parts')
    this.fixes = fixes
    this.track = track
    this.all = said
    this.said = this.all.is
    this.breaks = new Set(track.after)
    this.isVague = surePlaces(fixes).map((isSure) => !isSure)
    this.jumps = new Set(jumps)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One step of the line. What stands in a break is on the way neither before nor after it.
  between(from: number, to: number, step: number): Piece[] {
    const steps: [number, number] = [step - 1, step]
    if (this.breaks.has(step)) return this.over(from, to, steps)
    const ends = { from, to, steps, places: steps.map((i) => this.stepAt(i)), ids: [from, to] }
    const inside = this.said.slice(from + 1, to)
    const [before, after] = [this.said[from], this.said[to]]
    if ([before, after, ...inside].includes('straight'))
      return [{ ...ends, is: isDrawnOver(this.all, from, to) ? 'gone' : 'straight', isSaid: true }]
    if (before === 'stop' && after === 'stop') return [{ ...ends, is: 'stop', isSaid: true }]
    if (after === 'gone' && !isInto(this.all, to)) return [{ ...ends, is: 'gone', isSaid: true }]

    const took = this.secondsTo(from, to)
    const metres = metresBetween(this.stepAt(step - 1), this.stepAt(step))
    const isStill = took > TRACK.standsAfter && metres < (TRACK.leastStep / TRACK.standsAfter) * took
    const vague = this.vagueIn(from, to)
    if (isStill && !this.isWandering(from, vague, to))
      return [{ ...ends, is: took >= PARTS.stopFrom ? 'stop' : 'gone' }]
    if (vague.length >= PARTS.vagueFrom) return [{ ...ends, is: 'unsure', ...this.through(from, vague, to, steps) }]
    return [{ ...ends, is: this.isLost(from, to) ? 'straight' : 'gone' }]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Before the line begins, after it ends, and beside a break: `step` is the place of the line it hangs on.
  loose(from: number, to: number, step: number | null, isBefore = false): Piece[] {
    if (to <= from) return []
    const gap = sureGap(this.all, from, to)
    if (gap) {
      const [first, last] = gap
      const cut = { is: 'break' as const, from: first, to: last, ...this.trace(first, last, []), isSaid: true }
      return [...this.loose(from, first, step, isBefore), cut, ...this.loose(last, to, step, isBefore)]
    }
    if (this.said.slice(from, to + 1).some((is) => is === 'break' || is === 'straight'))
      return [{ is: 'break', from, to, ...this.trace(from, to, []), isSaid: true }]
    const vague = this.vagueIn(from - 1, to + 1)
    const steps = { steps: step === null ? null : ([step, step] satisfies [number, number]) }
    if (vague.length >= PARTS.vagueFrom) {
      const ends = step === null || isBefore ? [null, step ?? 0] : [step, null]
      return [{ is: 'unsure', from, to, ...steps, ...this.through(from, vague, to, ends) }]
    }
    if (this.secondsTo(from, to) < PARTS.stopFrom) return []
    const place = this.stepAt(step ?? 0)
    return [{ is: 'stop', from, to, ...steps, places: [place], ids: [from] }]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The clock stood, the signal jumped, or the person took this out. What the phone still said on either side is told too.
  private over(from: number, to: number, steps: [number, number]): Piece[] {
    const gap = sureGap(this.all, from, to)
    if (gap) {
      const [first, last] = gap
      const cut = {
        is: 'break' as const,
        from: first,
        to: last,
        steps,
        ...this.trace(first, last, steps),
        isSaid: true,
      }
      return [...this.loose(from, first, steps[0]), cut, ...this.loose(last, to, steps[1], true)]
    }
    const paused = this.fixes.after.filter((i) => i > from && i <= to)
    const [first, last] = [paused[0], paused.at(-1)]
    const ends = { steps, places: steps.map((i) => this.stepAt(i)), ids: [from, to] }
    const isSaid = this.said.slice(from, to + 1).includes('break')
    if (isSaid) return [{ is: 'break', from, to, ...ends, ...this.trace(from, to, steps), isSaid }]
    if (first === undefined || last === undefined) return [{ is: 'break', from, to, ...ends, isJump: true }]
    const [before, later] = [this.loose(from, first - 1, steps[0]), this.loose(last, to, steps[1], true)]
    const left = before.length ? first - 1 : from
    const back = later.length ? last : to
    return [...before, { is: 'break', from: left, to: back, ...ends }, ...later]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private vagueIn(from: number, to: number): number[] {
    const found: number[] = []
    for (let i = from + 1; i < to; i++) {
      if ((this.isVague[i] || this.jumps.has(i)) && this.said[i] === NOT_SAID) found.push(i)
    }
    return found
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Both ends lie side by side, but the phone was hardly ever sure in between, and did not feel that it stood.
  private isWandering(from: number, vague: number[], to: number): boolean {
    if (vague.length < PARTS.vagueFrom || vague.length < (to - from) / 2) return false
    const felt = vague.flatMap((i) => this.fixes.speed[i] ?? [])
    return felt.length > 0 && median(felt) >= TRACK.stillBelow
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private secondsTo(from: number, to: number): number {
    return (this.fixes.t[to] ?? 0) - (this.fixes.t[from] ?? 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isLost(from: number, to: number): boolean {
    for (let i = from + 1; i <= to; i++) if (this.secondsTo(i - 1, i) > LIVE.lostAfter) return true
    return false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Places the phone was not sure of, from the line and back to it. Those that nobody could reach are not on it.
  private through(
    from: number,
    vague: number[],
    to: number,
    [first, last]: (number | null | undefined)[],
  ): Pick<Part, 'places' | 'ids' | 'doubtM' | 'doubts'> {
    const { lat, lon } = this.fixes
    const begin = typeof first === 'number' ? [{ id: from, place: this.stepAt(first) }] : []
    const end = typeof last === 'number' ? [{ id: to, place: this.stepAt(last) }] : []
    const near = vague.filter((id) => !this.jumps.has(id))
    const middle = near.map((id) => ({ id, place: { lat: lat[id] ?? 0, lon: lon[id] ?? 0 } }))
    const doubtM = near.length ? median(near.map((id) => this.fixes.acc[id] ?? 0)) : 0
    const all = [...begin, ...middle, ...end]
    const doubts = [...begin.map(() => 0), ...near.map((id) => this.fixes.acc[id] ?? 0), ...end.map(() => 0)]
    return { doubtM, doubts, places: all.map(({ place }) => place), ids: all.map(({ id }) => id) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What the phone said in a stretch that the person took out: still there, and no part of the way.
  private trace(from: number, to: number, [first, last]: number[]): Pick<Part, 'places' | 'ids' | 'doubtM'> {
    const taken = this.said.flatMap((is, i) => (i >= from && i <= to && is !== NOT_SAID ? [i] : []))
    return { ...this.through(from, taken, to, [first, last]), doubtM: 0 }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private stepAt(step: number): Place {
    return { lat: this.track.lat[step] ?? 0, lon: this.track.lon[step] ?? 0 }
  }
}
