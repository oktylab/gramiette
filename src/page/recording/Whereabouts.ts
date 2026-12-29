import { z } from 'zod'
import { Listeners } from '@/page/Listeners'
import { StoredValue } from '@/page/storage/StoredValue'
import type { Place } from '@/rules/activity/distance'
import type { Noticed } from './places'
import { recorder } from './Recorder'

export interface Whereabout {
  /** null until the phone said it for the first time ever */
  place: Place | null
  /** metres it may be off; null for a place from before */
  acc: number | null
  /** degrees from north that the phone points to; null when it does not know */
  heading: number | null
}

const Known = z.object({ place: z.object({ lat: z.number(), lon: z.number() }).nullable().default(null) })
const stored = new StoredValue('portion.lastPlace', Known)
const NOWHERE: Whereabout = { place: null, acc: null, heading: null }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where somebody is, for every map alike: the dot of one screen is still there on the next. It is asked for while a map
// is open, and what was known last opens the first one.
class Whereabouts {
  private known: Whereabout | null = null
  private readonly listeners = new Listeners()
  private open = 0
  private leave: (() => void) | null = null

  readonly now = (): Whereabout => (this.known ??= { ...NOWHERE, place: stored.get().place })

  readonly atStart = (): Whereabout => NOWHERE

  // A field, because React calls it by itself.
  readonly subscribe = (listener: () => void): (() => void) => {
    const unlisten = this.listeners.subscribe(listener)
    this.open++
    if (this.open === 1) this.look()
    return () => {
      unlisten()
      this.open--
      // the next screen opens in the same moment, and the receiver should not start again for it
      setTimeout(() => !this.open && this.rest(), 1500)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Also after the person allowed it.
  look(): void {
    void recorder.places.allowed().then((allowed) => {
      if (allowed === 'yes' && this.open && !this.leave) this.leave = recorder.places.watch(this.notice)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private rest(): void {
    this.leave?.()
    this.leave = null
    const { place } = this.now()
    if (place) stored.change({ place })
  }

  private readonly notice = ({ lat, lon, acc, isOld, heading }: Noticed): void => {
    const before = this.now()
    const isPlace = lat !== undefined && lon !== undefined
    this.known = {
      ...before,
      ...(isPlace && { place: { lat, lon }, acc: isOld ? null : (acc ?? null) }),
      ...(heading !== undefined && { heading }),
    }
    this.listeners.tell()
  }
}

export const whereabouts = new Whereabouts()
