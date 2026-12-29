import { reducedMotion } from '@/page/app/look/LessMotion'
import type { Whereabout } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'

// How long the dot takes to a new place, which comes once a second.
const GLIDE_MS = 900
// How fast the arrow follows the hand: it gets this much closer in the time.
const TURN_MS = 110
// A dot that far away, in degrees, was somewhere else before and jumps there.
const JUMP = 0.004

export interface Shown {
  place: Place | null
  heading: number | null
  isGliding: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Between what the phone says and what is seen: the dot walks to its new place, and the arrow swings.
export class Glide {
  private from: Place | null = null
  private target: Place | null = null
  private since = 0
  private turnedTo: number | null = null
  private heading: number | null = null
  private last = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  to({ place, heading }: Whereabout): void {
    this.turnedTo = heading
    this.heading ??= heading
    if (!place || (place.lat === this.target?.lat && place.lon === this.target.lon)) return
    const shown = this.placeNow()
    const isFar = !shown || Math.hypot(shown.lat - place.lat, shown.lon - place.lon) > JUMP
    this.from = isFar || reducedMotion() ? place : shown
    this.target = place
    this.since = performance.now()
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
    const isGliding = at - this.since < GLIDE_MS || Math.abs(left) > 0.5
    return { place: this.placeNow(), heading: this.heading, isGliding }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private placeNow(): Place | null {
    const { from, target } = this
    if (!from || !target) return target
    const share = Math.min(1, (performance.now() - this.since) / GLIDE_MS)
    return { lat: from.lat + (target.lat - from.lat) * share, lon: from.lon + (target.lon - from.lon) * share }
  }
}
