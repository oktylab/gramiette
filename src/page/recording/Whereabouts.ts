import { z } from 'zod'
import { Listeners } from '@/core/Listeners'
import { StoredValue } from '@/page/storage/StoredValue'
import type { Place } from '@/rules/activity/line/line'
import type { Noticed } from './places'
import { recorder } from './Recorder'

const Known = z.object({
  place: z.object({ lat: z.number(), lon: z.number() }).nullable().default(null),
  isOff: z.boolean().default(true),
})

const NOWHERE: Whereabout = { place: null, acc: null, heading: null, isOff: null }

export interface Whereabout {
  place: Place | null
  acc: number | null
  heading: number | null
  isOff: boolean | null
}

const stored = new StoredValue('portion.lastPlace', Known)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Whereabouts {
  private known: Whereabout | null = null
  private readonly listeners = new Listeners()
  private open = 0
  private leave: (() => void) | null = null
  private isSent = false

  readonly now = (): Whereabout => (this.known ??= { ...NOWHERE, ...stored.get() })

  readonly atStart = (): Whereabout => NOWHERE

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
      setTimeout(() => !this.open && this.rest(), 1500)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  look(): void {
    void recorder.places.allowed().then((allowed) => {
      if (allowed !== 'yes') this.notice({ isOff: true })
      else if (this.open && !this.leave) this.leave = recorder.places.watch(this.notice)
    })
  }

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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function askForPlace(): Promise<void> {
  const { places } = recorder
  const allowed = await places.allowed()
  if (allowed === 'yes' || (allowed === 'unasked' && (await places.ask()))) await places.turnOn()
}
