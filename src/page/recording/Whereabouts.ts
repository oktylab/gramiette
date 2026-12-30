import { z } from 'zod'
import { Listeners } from '@/page/Listeners'
import { StoredValue } from '@/page/storage/StoredValue'
import type { Place } from '@/rules/activity/distance'
import { askForPlace } from './askForPlace'
import type { Noticed } from './places'
import { recorder } from './Recorder'

export interface Whereabout {
  /** the last one that is known; null until the phone said one for the first time ever */
  place: Place | null
  /** metres it may be off; null for a place from before, where the phone may not be any more */
  acc: number | null
  /** degrees from north that the phone points to; null when it does not know */
  heading: number | null
  /** the phone does not say where it is: refused, or switched off. Null until that is known */
  isOff: boolean | null
}

const Known = z.object({
  place: z.object({ lat: z.number(), lon: z.number() }).nullable().default(null),
  // whoever never had a place has not allowed it yet
  isOff: z.boolean().default(true),
})
const stored = new StoredValue('portion.lastPlace', Known)
const NOWHERE: Whereabout = { place: null, acc: null, heading: null, isOff: null }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where somebody is, for every map alike: the dot of one screen is still there on the next. It is asked for while a map
// is open, and what was known last opens the first one.
class Whereabouts {
  private known: Whereabout | null = null
  private readonly listeners = new Listeners()
  private open = 0
  private leave: (() => void) | null = null
  // Sent to the settings of the phone for the permission: what is still missing is asked for when they are back.
  private isSent = false

  readonly now = (): Whereabout => (this.known ??= { ...NOWHERE, ...stored.get() })

  readonly atStart = (): Whereabout => NOWHERE

  // A field, because React calls it by itself.
  readonly subscribe = (listener: () => void): (() => void) => {
    const unlisten = this.listeners.subscribe(listener)
    this.open++
    if (this.open === 1) {
      this.look()
      document.addEventListener('visibilitychange', this.back)
    }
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
      if (allowed !== 'yes') this.notice({ isOff: true })
      else if (this.open && !this.leave) this.leave = recorder.places.watch(this.notice)
    })
  }

  // Somebody wants to know where they are, and the phone may not say it or is told not to: the phone asks them.
  readonly wake = async (): Promise<void> => {
    if (!this.now().isOff) return
    const { places } = recorder
    if ((await places.allowed()) === 'no') {
      this.isSent = true
      return places.openSettings()
    }
    await askForPlace()
    this.look()
  }

  private readonly back = (): void => {
    if (document.hidden || !this.now().isOff) return
    const wasSent = this.isSent
    this.isSent = false
    void recorder.places.allowed().then(async (allowed) => {
      if (allowed !== 'yes') return
      if (wasSent) await askForPlace()
      this.look()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private rest(): void {
    document.removeEventListener('visibilitychange', this.back)
    this.leave?.()
    this.leave = null
    this.known = { ...this.now(), acc: null }
    const { place } = this.known
    if (place) stored.change({ place })
  }

  private readonly notice = ({ lat, lon, acc, isOld, heading, isOff }: Noticed): void => {
    const before = this.now()
    const isPlace = lat !== undefined && lon !== undefined
    // the next start then opens with the right button
    if (isOff !== undefined && isOff !== stored.get().isOff) stored.change({ isOff })
    this.known = {
      ...before,
      ...(isPlace && { place: { lat, lon }, acc: isOld ? null : (acc ?? null) }),
      ...(heading !== undefined && { heading }),
      ...(isOff !== undefined && { isOff }),
      ...(isOff && { acc: null }),
    }
    this.listeners.tell()
  }
}

export const whereabouts = new Whereabouts()
