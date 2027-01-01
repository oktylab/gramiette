import { MAP_GLIDE } from '@/frontend/config/map/mapMarks'
import { isSamePlace, offOf, type MapPassed, passedAt } from '@/frontend/utils/map/mapPassed'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import type { RecorderWhereabout } from '@/frontend/services/recorder/RecorderWhereabouts'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapShownDot {
  place: MapPassed | null
  end: LinePlace[]
  heading: number | null
  isGliding: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapGlide {
  private tail: MapPassed[] = []
  private path: MapPassed[] = []
  private beside: LinePlace[] = []
  private from = 0
  private since = 0
  private takes: number = MAP_GLIDE.mostMs
  private turnedTo: number | null = null
  private heading: number | null = null
  private last = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  to({ place, heading }: Pick<RecorderWhereabout, 'place' | 'heading'>, tail: MapPassed[]): void {
    this.turnedTo = heading
    this.heading ??= heading
    if (tail.length) {
      if (tail !== this.tail) this.leave(tail, tail)
    } else if (place && (this.tail.length || !isSamePlace(place, this.path[0]))) this.leave([{ ...place, t: 0 }], tail)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  now(): MapShownDot {
    const at = performance.now()
    let left = 0
    if (this.turnedTo !== null && this.heading !== null) {
      left = ((this.turnedTo - this.heading + 540) % 360) - 180
      this.heading =
        (this.heading + left * (1 - Math.exp(-Math.min(100, at - this.last) / MAP_GLIDE.turnMs)) + 360) % 360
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
  private leave(path: MapPassed[], tail: MapPassed[]): void {
    const at = performance.now()
    const { share } = this
    const before = this.seen(share)
    const dot = this.dotOn(before, share)
    const newest = path.at(-1)?.t ?? 0
    const isOnWay = tail.length > 0 && this.tail.length > 0
    const left = isOnWay && dot ? Math.min(dot.t, newest) : newest
    const start = passedAt(path, left)
    const none: LinePlace = { lat: 0, lon: 0 }
    const off = dot && start ? offOf(dot, start) : none
    const isThere = !dot || Math.hypot(off.lat, off.lon) > MAP_GLIDE.jumpDegrees || reducedMotion()
    this.from = isThere ? newest : left
    this.path = start
      ? [...path.filter(({ t }) => t < left), { ...start, t: left }, ...path.filter(({ t }) => t > left)]
      : path
    this.beside = this.path.map((place) => {
      if (isThere) return none
      if (place.t >= left) return off
      const was = isOnWay && place.t >= (before[0]?.t ?? Infinity) ? passedAt(before, place.t) : null
      return was ? offOf(was, place) : none
    })
    this.tail = tail
    this.takes = Math.min(MAP_GLIDE.mostMs, (at - this.since) * MAP_GLIDE.longer)
    this.since = at
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get share(): number {
    return this.takes ? Math.min(1, (performance.now() - this.since) / this.takes) : 1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private seen(share: number): MapPassed[] {
    return this.path.map(({ t, lat, lon }, i) => {
      const off = this.beside[i] ?? { lat: 0, lon: 0 }
      return { t, lat: lat + off.lat * (1 - share), lon: lon + off.lon * (1 - share) }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private dotOn(seen: MapPassed[], share: number): MapPassed | null {
    const t = this.from + ((seen.at(-1)?.t ?? this.from) - this.from) * share
    const on = passedAt(seen, t)
    return on && { ...on, t }
  }
}
