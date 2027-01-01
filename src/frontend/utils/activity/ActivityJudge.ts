import type { Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { LIVE, PARTS, TRACK } from '@/shared/config/activity/activity'
import { median } from '@/shared/utils/numbers'
import { metresBetween, type LinePlace } from '@/shared/calculations/activity/line/line'
import type { Said } from '@/shared/calculations/activity/way/said'
import { isInto } from '@/shared/calculations/activity/way/sure'
import type { ActivityWay } from '@/shared/calculations/activity/engine/activityEngine'
import type { ActivityPart } from '@/frontend/schemas/activityParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Piece = Pick<ActivityPart, 'is' | 'from' | 'to'> & Partial<ActivityPart>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityJudge {
  private readonly fixes: Fixes
  private readonly track: Track
  private readonly all: Said
  private readonly said: Said['is']
  private readonly isVague: boolean[]
  private readonly isRough: boolean[]
  private readonly others: Set<number>
  private readonly jumps: Set<number>
  private readonly breaks: Set<number>

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(fixes: Fixes, { track, jumps, trusts }: Pick<ActivityWay, 'track' | 'jumps' | 'trusts'>, said: Said) {
    if (!track) throw new Error('a way without a line has no parts')
    this.fixes = fixes
    this.track = track
    this.all = said
    this.said = this.all.is
    this.breaks = new Set(track.after)
    this.isVague = trusts.map((trust) => trust !== 'sure' && trust !== 'beside')
    this.isRough = trusts.map((trust) => trust === 'rough')
    this.others = new Set(fixes.networks)
    this.jumps = new Set(jumps)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  between(from: number, to: number, step: number): Piece[] {
    const steps: [number, number] = [step - 1, step]
    if (this.breaks.has(step)) return this.over(from, to, steps)
    if (from === to) return [{ is: 'straight', from, to, steps, began: this.track.t[step - 1] ?? 0 }]
    const ends = { is: 'gone' as const, from, to, steps, places: steps.map((i) => this.stepAt(i)), ids: [from, to] }
    const told = this.toldBetween(ends)
    if (told) return [told]

    const stood = this.stoodBetween(from, to, step)
    const guessed = stood?.isSure ? null : this.guessedBetween(ends)
    if (guessed) return [guessed]
    if (stood) return [{ ...ends, is: stood.is }]
    const vague = this.vagueIn(from, to)
    if (vague.length >= PARTS.vagueFrom) return [{ ...ends, is: 'unsure', ...this.through(from, vague, to, steps) }]
    return [{ ...ends, is: this.isLost(from, to) ? 'straight' : 'gone' }]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  loose(from: number, to: number, step: number | null, isBefore = false): Piece[] {
    if (to <= from) return []
    const gap = this.sureGap(from, to)
    if (gap) {
      const [first, last] = gap
      const cut = { is: 'break' as const, from: first, to: last, ...this.trace(first, last, []), isSaid: true }
      return [...this.loose(from, first, step, isBefore), cut, ...this.loose(last, to, step, isBefore)]
    }
    if (this.said.slice(from, to + 1).some((is) => is === 'break' || is === 'straight'))
      return [{ is: 'break', from, to, ...this.trace(from, to, []), isSaid: true }]
    const vague = this.vagueIn(from - 1, to + 1)
    const steps = { steps: step === null ? null : ([step, step] satisfies [number, number]) }
    const isOpen = step === null || this.isWandering(from - 1, vague, to + 1)
    if (isOpen && vague.length >= PARTS.vagueFrom) {
      const ends = step === null || isBefore ? [null, step ?? 0] : [step, null]
      return [{ is: 'unsure', from, to, ...steps, ...this.through(from, vague, to, ends) }]
    }
    if (this.secondsTo(from, to) < PARTS.stopFrom) return []
    const place = this.stepAt(step ?? 0)
    return [{ is: 'stop', from, to, ...steps, places: [place], ids: [from] }]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private over(from: number, to: number, steps: [number, number]): Piece[] {
    const gap = this.sureGap(from, to)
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
  private stoodBetween(from: number, to: number, step: number): { is: 'stop' | 'gone'; isSure: boolean } | null {
    const took = this.secondsTo(from, to)
    const metres = metresBetween(this.stepAt(step - 1), this.stepAt(step))
    const isSlow = took > TRACK.standsAfter && metres < (TRACK.leastStep / TRACK.standsAfter) * took
    if (!isSlow || this.isWandering(from, this.vagueIn(from, to), to)) return null
    const isStop = took >= PARTS.stopFrom
    return { is: isStop ? 'stop' : 'gone', isSure: isStop || (metres < TRACK.leastStep && !this.isGuessed(to)) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private vagueIn(from: number, to: number): number[] {
    const found: number[] = []
    for (let i = from + 1; i < to; i++) {
      if ((this.isVague[i] || this.jumps.has(i)) && this.said[i] === 'recorded') found.push(i)
    }
    return found
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isWandering(from: number, vague: number[], to: number): boolean {
    if (vague.length < PARTS.vagueFrom || vague.length < (to - from) / 2) return false
    const felt = vague.flatMap((i) => this.fixes.speed[i] ?? [])
    return felt.length > 0 && median(felt) >= PARTS.movesFrom
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private secondsTo(from: number, to: number): number {
    return (this.fixes.t[to] ?? 0) - (this.fixes.t[from] ?? 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toldBetween(ends: Piece): Piece | null {
    const { from, to } = ends
    const [before, after] = [this.said[from], this.said[to]]
    if ([before, after, ...this.said.slice(from + 1, to)].includes('straight'))
      return { ...ends, is: this.isDrawnOver(from, to) ? 'gone' : 'straight', isSaid: true }
    if (before === 'stop' && after === 'stop') return { ...ends, is: 'stop', isSaid: true }
    return after === 'gone' && !isInto(this.all, to) ? { ...ends, is: 'gone', isSaid: true } : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private guessedBetween(ends: Piece): Piece | null {
    const doubts = [ends.from, ends.to].map((i) => (this.isGuessed(i) ? (this.fixes.acc[i] ?? 0) : 0))
    return doubts.some(Boolean) ? { ...ends, is: 'unsure', doubts, doubtM: Math.max(...doubts) } : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isGuessed(i: number): boolean {
    return !!this.isRough[i] && this.said[i] === 'recorded'
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isLost(from: number, to: number): boolean {
    let last = from
    for (let i = from + 1; i <= to; i++) {
      if (this.others.has(i)) continue
      if (this.secondsTo(last, i) > LIVE.lostAfter) return true
      last = i
    }
    return false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private through(
    from: number,
    vague: number[],
    to: number,
    [first, last]: (number | null | undefined)[],
  ): Pick<ActivityPart, 'places' | 'ids' | 'doubtM' | 'doubts'> {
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
  private trace(from: number, to: number, [first, last]: number[]): Pick<ActivityPart, 'places' | 'ids' | 'doubtM'> {
    const taken = this.said.flatMap((is, i) => (i >= from && i <= to && is !== 'recorded' ? [i] : []))
    return { ...this.through(from, taken, to, [first, last]), doubtM: 0 }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private stepAt(step: number): LinePlace {
    return { lat: this.track.lat[step] ?? 0, lon: this.track.lon[step] ?? 0 }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isDrawnOver(from: number, to: number): boolean {
    const { is, isSure } = this.all
    return !is.some((what, i) => i >= from && i <= to && what === 'straight' && !isSure[i])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private sureGap(from: number, to: number): [number, number] | null {
    const { is, isSure } = this.all
    let [first, last] = [-1, -1]
    for (let i = from; i <= to; i++) {
      if (!isSure[i] || (is[i] !== 'break' && is[i] !== 'straight')) continue
      if (first < 0) first = i
      last = i
    }
    return first < 0 ? null : [Math.max(from, first - 1), Math.min(to, last + 1)]
  }
}
