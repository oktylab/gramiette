import { RECORDER } from '@/frontend/config/recorder/recorder'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { RecorderPlace } from '@/frontend/schemas/recorder/recorderPlace'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import { StorageStoredValue } from '@/frontend/services/storage/StorageStoredValue'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import type { RecorderNoticed } from './recorderPlaces'
import type { RawPlace } from '@/shared/calculations/activity/line/fixes'
import { recorder } from './Recorder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecorderHeard extends RawPlace {
  t: number
  acc: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecorderWhereabout {
  place: LinePlace | null
  acc: number | null
  heading: number | null
  isOff: boolean | null
  heard: readonly RecorderHeard[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class RecorderWhereabouts {
  private readonly nowhere: RecorderWhereabout = { place: null, acc: null, heading: null, isOff: null, heard: [] }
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
    void recorder.places.allowed('place').then((allowed) => {
      if (allowed !== 'yes') this.notice({ isOff: true })
      else if (this.watching && !this.leave) this.leave = recorder.places.watch(this.notice)
    })
  }

  readonly wake = async (): Promise<void> => {
    if (!this.now().isOff) return
    const { places } = recorder
    if ((await places.allowed('place')) === 'no') {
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
    void recorder.places.allowed('place').then(async (allowed) => {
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
    this.known = { ...this.now(), acc: null, heard: [] }
    const { place } = this.known
    if (place) this.stored.change({ place })
  }

  private readonly notice = ({ heading, isOff, ...noticed }: RecorderNoticed): void => {
    if (isOff !== undefined && isOff !== this.stored.get().isOff) this.stored.change({ isOff })
    this.known = {
      ...this.now(),
      ...(heading !== undefined && { heading }),
      ...(isOff !== undefined && { isOff }),
      ...(isOff && { acc: null, heard: [] }),
    }
    this.notePlace(noticed)
    this.listeners.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private notePlace({ provider, lat, lon, acc, isOld, isBeside }: RecorderNoticed): void {
    if (lat === undefined || lon === undefined) return
    if (provider && acc !== undefined && !isOld) {
      const others = this.now().heard.filter((other) => other.provider !== provider)
      this.known = { ...this.now(), heard: [...others, { provider, lat, lon, acc, t: Date.now() / 1000 }] }
    }
    recorder.heard()
    if (isBeside) return
    this.known = { ...this.now(), place: { lat, lon }, acc: isOld ? null : (acc ?? null) }
    clearTimeout(this.ages)
    if (!isOld) this.ages = setTimeout(this.age, RECORDER.oldAfterMs)
  }

  private readonly age = (): void => {
    this.known = { ...this.now(), acc: null }
    this.listeners.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askForPlace(): Promise<void> {
    const { places } = recorder
    const allowed = await places.allowed('place')
    if (allowed === 'yes' || (allowed === 'unasked' && (await places.ask('place')))) await places.turnOn()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recorderWhereabouts = new RecorderWhereabouts()
