import { reducedMotion } from '@/page/app/look/LessMotion'
import type { Whereabout } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { along, type Passed } from './passed'

// How long a new place takes at most, and how much longer than it was until it came: nothing stands still before the next.
const GLIDE_MS = 1100
const LONGER = 1.1
// How fast the arrow follows the hand: it gets this much closer in the time.
const TURN_MS = 110
// A dot that far away, in degrees, was somewhere else before and jumps there.
const JUMP = 0.004
const NONE: Place = { lat: 0, lon: 0 }

export interface Shown {
  place: Place | null
  /** the end of the line as far as the dot has come. None while the dot is where the phone says */
  end: Place[]
  heading: number | null
  isGliding: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Between what is known each second and what is seen: the end of the line goes over into the new one, the dot walks along it,
// and the arrow swings.
export class Glide {
  private tail: Passed[] = []
  private path: Passed[] = []
  // how far beside each place of the path it was seen when the path came
  private beside: Place[] = []
  // the second of the way the dot left from
  private from = 0
  private since = 0
  private takes = GLIDE_MS
  private turnedTo: number | null = null
  private heading: number | null = null
  private last = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `tail`: the end of the line, which the dot is on. Without one it goes straight to where the phone says.
  to({ place, heading }: Whereabout, tail: Passed[]): void {
    this.turnedTo = heading
    this.heading ??= heading
    if (tail.length) {
      if (tail !== this.tail) this.leave(tail, tail)
    } else if (place && (this.tail.length || !isSame(place, this.path[0]))) this.leave([{ ...place, t: 0 }], tail)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  now(): Shown {
    const at = performance.now()
    let left = 0
    if (this.turnedTo !== null && this.heading !== null) {
      left = ((this.turnedTo - this.heading + 540) % 360) - 180
      this.heading = (this.heading + left * (1 - Math.exp(-Math.min(100, at - this.last) / TURN_MS)) + 360) % 360
    }
    this.last = at
    const { share } = this
    const seen = this.seen(share)
    const place = this.dotOn(seen, share)
    const end = this.tail.length && place ? [...seen.filter(({ t }, i) => !i || t < place.t), place] : []
    return { place, end, heading: this.heading, isGliding: share < 1 || Math.abs(left) > 0.5 }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private leave(path: Passed[], tail: Passed[]): void {
    const at = performance.now()
    const { share } = this
    const before = this.seen(share)
    const dot = this.dotOn(before, share)
    const newest = path.at(-1)?.t ?? 0
    const isOnWay = tail.length > 0 && this.tail.length > 0
    const left = isOnWay && dot ? Math.min(dot.t, newest) : newest
    const start = along(path, left)
    const off = dot && start ? apart(dot, start) : NONE
    const isThere = !dot || Math.hypot(off.lat, off.lon) > JUMP || reducedMotion()
    this.from = isThere ? newest : left
    this.path = start
      ? [...path.filter(({ t }) => t < left), { ...start, t: left }, ...path.filter(({ t }) => t > left)]
      : path
    this.beside = this.path.map((place) => {
      if (isThere) return NONE
      if (place.t >= left) return off
      const was = isOnWay && place.t >= (before[0]?.t ?? Infinity) ? along(before, place.t) : null
      return was ? apart(was, place) : NONE
    })
    this.tail = tail
    this.takes = Math.min(GLIDE_MS, (at - this.since) * LONGER)
    this.since = at
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get share(): number {
    return this.takes ? Math.min(1, (performance.now() - this.since) / this.takes) : 1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private seen(share: number): Passed[] {
    return this.path.map(({ t, lat, lon }, i) => {
      const off = this.beside[i] ?? NONE
      return { t, lat: lat + off.lat * (1 - share), lon: lon + off.lon * (1 - share) }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private dotOn(seen: Passed[], share: number): Passed | null {
    const t = this.from + ((seen.at(-1)?.t ?? this.from) - this.from) * share
    const on = along(seen, t)
    return on && { ...on, t }
  }
}

const apart = (one: Place, other: Place): Place => ({ lat: one.lat - other.lat, lon: one.lon - other.lon })
const isSame = (one: Place, other?: Place): boolean => one.lat === other?.lat && one.lon === other.lon
