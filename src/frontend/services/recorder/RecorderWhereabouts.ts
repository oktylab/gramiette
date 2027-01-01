import { RECORDER } from '@/frontend/config/recorder'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { RecorderPlace } from '@/frontend/schemas/recorderPlace'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import { StorageStoredValue } from '@/frontend/services/storage/StorageStoredValue'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import type { RecorderNoticed } from './recorderPlaces'
import { recorder } from './Recorder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecorderWhereabout {
  place: LinePlace | null
  acc: number | null
  heading: number | null
  isOff: boolean | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class RecorderWhereabouts {
  private readonly nowhere: RecorderWhereabout = { place: null, acc: null, heading: null, isOff: null }
  private readonly stored = new StorageStoredValue(STORAGE_KEYS.lastPlace, RecorderPlace)
  private known: RecorderWhereabout | null = null
  private readonly listeners = new EventListeners()
  private watching = 0
  private leave: (() => void) | null = null
  private isSent = false
  readonly subscribe = this.listeners.subscribe
  private ages: ReturnType<typeof setTimeout> | undefined

  readonly now = (): RecorderWhereabout => (this.known ??= { ...this.nowhere, ...this.stored.get() })

  readonly atStart = (): RecorderWhereabout => this.nowhere

  readonly watch = (): (() => void) => {
    this.watching++
    if (this.watching === 1) {
      this.look()
      document.addEventListener('visibilitychange', this.back)
    }
    return () => {
      this.watching--
      setTimeout(() => !this.watching && this.rest(), RECORDER.restsAfterMs)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  look(): void {
    void recorder.places.allowed().then((allowed) => {
      if (allowed !== 'yes') this.notice({ isOff: true })
      else if (this.watching && !this.leave) this.leave = recorder.places.watch(this.notice)
    })
  }

  readonly wake = async (): Promise<void> => {
    if (!this.now().isOff) return
    const { places } = recorder
    if ((await places.allowed()) === 'no') {
      this.isSent = true
      return places.openSettings()
    }
    await this.askForPlace()
    this.look()
  }

  private readonly back = (): void => {
    if (document.hidden || !this.now().isOff) return
    const wasSent = this.isSent
    this.isSent = false
    void recorder.places.allowed().then(async (allowed) => {
      if (allowed !== 'yes') return
      if (wasSent) await this.askForPlace()
      this.look()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private rest(): void {
    document.removeEventListener('visibilitychange', this.back)
    this.leave?.()
    this.leave = null
    clearTimeout(this.ages)
    this.known = { ...this.now(), acc: null }
    const { place } = this.known
    if (place) this.stored.change({ place })
  }

  private readonly notice = ({ lat, lon, acc, isOld, heading, isOff }: RecorderNoticed): void => {
    const before = this.now()
    const isPlace = lat !== undefined && lon !== undefined
    if (isOff !== undefined && isOff !== this.stored.get().isOff) this.stored.change({ isOff })
    this.known = {
      ...before,
      ...(isPlace && { place: { lat, lon }, acc: isOld ? null : (acc ?? null) }),
      ...(heading !== undefined && { heading }),
      ...(isOff !== undefined && { isOff }),
      ...(isOff && { acc: null }),
    }
    this.listeners.tell()
    if (!isPlace) return
    clearTimeout(this.ages)
    if (!isOld) this.ages = setTimeout(this.age, RECORDER.oldAfterMs)
    recorder.heard()
  }

  private readonly age = (): void => {
    this.known = { ...this.now(), acc: null }
    this.listeners.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askForPlace(): Promise<void> {
    const { places } = recorder
    const allowed = await places.allowed()
    if (allowed === 'yes' || (allowed === 'unasked' && (await places.ask()))) await places.turnOn()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recorderWhereabouts = new RecorderWhereabouts()
