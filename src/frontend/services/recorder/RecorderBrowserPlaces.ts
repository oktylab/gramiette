import { RECORDER } from '@/frontend/config/recorder'
import type { ClockIs, RecordingSource } from '@/shared/enums/activity'
import type { Bytes } from '@/shared/utils/packed'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import type { ActivityClock } from '@/shared/schemas/activity/activities'
import { storagePhone } from '@/frontend/services/storage/StoragePhone'
import { stopped } from '@/frontend/utils/activity/activityClock'
import type { RecorderAllowed, RecorderNoticed, RecorderPlaces, RecorderRead, RecorderRun } from './recorderPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecorderBrowserPlaces implements RecorderPlaces {
  private id: string | null = null
  private lines: string[] = []
  private clock: ActivityClock | null = null
  private watching: number | null = null
  private isRefused = false
  private latest: GeolocationPosition | null = null

  readonly allowed = async (): Promise<RecorderAllowed> => {
    if (!('geolocation' in navigator)) return 'no'
    try {
      const { state } = await navigator.permissions.query({ name: 'geolocation' })
      return ({ granted: 'yes', denied: 'no', prompt: 'unasked' } as const)[state]
    } catch {
      return 'unasked'
    }
  }

  readonly ask = (): Promise<boolean> =>
    new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve(true),
        ({ code, PERMISSION_DENIED }) => resolve(code !== PERMISSION_DENIED),
        { enableHighAccuracy: true, timeout: 10 * 1000 },
      )
    })

  readonly watch = (onNoticed: (noticed: RecorderNoticed) => void): (() => void) => {
    const turn = (event: DeviceOrientationEvent): void => {
      const heading = this.headingOf(event)
      if (heading !== null) onNoticed({ heading })
    }
    onNoticed({ isOff: false })
    const watching = navigator.geolocation.watchPosition(
      (latest) => {
        this.latest = latest
        const { latitude: lat, longitude: lon, accuracy: acc } = latest.coords
        onNoticed({ lat, lon, acc })
      },
      ({ code, PERMISSION_DENIED }) => code === PERMISSION_DENIED && onNoticed({ isOff: true }),
      { enableHighAccuracy: true, maximumAge: 5 * 1000 },
    )
    window.addEventListener('deviceorientationabsolute', turn)
    return () => {
      navigator.geolocation.clearWatch(watching)
      window.removeEventListener('deviceorientationabsolute', turn)
    }
  }

  readonly start = async ({ id, seconds }: RecorderRun): Promise<void> => {
    this.lines = this.written(id)
    this.id = id
    this.clock = { seconds, goingSince: null }
    await this.resume()
  }

  readonly pause = async (): Promise<void> => {
    if (this.watching !== null) navigator.geolocation.clearWatch(this.watching)
    this.watching = null
    const now = new Date()
    if (this.clock?.goingSince) this.say('pause', now)
    if (this.clock) this.clock = stopped(this.clock, now)
    this.write()
  }

  readonly resume = async (): Promise<void> => {
    if (!this.clock || this.watching !== null) return
    this.isRefused = false
    const now = new Date()
    this.say(this.lines.length ? 'resume' : 'start', now)
    this.clock = { ...this.clock, goingSince: now.toISOString() }
    const { latest } = this
    if (latest && now.getTime() - latest.timestamp <= RECORDER.oldAfterMs) this.add(latest)
    this.watching = navigator.geolocation.watchPosition(this.add, this.fail, {
      enableHighAccuracy: true,
      maximumAge: 0,
    })
  }

  readonly stop = async (): Promise<void> => {
    await this.pause()
    this.clock = null
  }

  readonly read = async (id: string, from: number): Promise<RecorderRead> => {
    const isIts = id === this.id
    const lines = isIts ? this.lines : this.written(id)
    const isOff = isIts ? this.isRefused : (await this.allowed()) === 'no'
    return { lines: lines.slice(from), to: lines.length, isAll: true, clock: isIts ? this.clock : null, isOff }
  }

  readonly finish = async (id: string): Promise<ReadableStream<Bytes> | null> => {
    if (id === this.id) this.say('finish', new Date())
    const lines = id === this.id ? this.lines : this.written(id)
    return new Blob([lines.join('\n')]).stream()
  }

  readonly openSettings = async (): Promise<void> => undefined
  readonly turnOn = async (): Promise<boolean> => true

  private readonly fail = ({ code, PERMISSION_DENIED }: GeolocationPositionError): void => {
    this.isRefused = code === PERMISSION_DENIED
  }

  private readonly add = ({ coords, timestamp }: GeolocationPosition): void => {
    const { latitude, longitude, accuracy, altitude, altitudeAccuracy, speed, heading } = coords
    this.put('gps', {
      provider: 'gps',
      time: timestamp,
      elapsedRealtimeNanos: timestamp * 1e6,
      ...{ latitude, longitude, accuracy, altitude, speed },
      verticalAccuracyMeters: altitudeAccuracy,
      bearing: heading,
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private say(is: ClockIs, now: Date): void {
    const currentTimeMillis = now.getTime()
    this.put('clock', { is, currentTimeMillis, elapsedRealtimeNanos: currentTimeMillis * 1e6, boot_count: 0 })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private put(source: RecordingSource, reading: object): void {
    this.lines.push(JSON.stringify({ [source]: reading }))
    if (this.lines.length % RECORDER.writesEvery === 0) this.write()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private write(): void {
    if (this.id) storagePhone.set(STORAGE_KEYS.recording, [this.id, ...this.lines].join('\n'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private written(id: string): string[] {
    const [of, ...lines] = (storagePhone.get(STORAGE_KEYS.recording) ?? '').split('\n')
    return of === id ? lines : []
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private headingOf({ alpha }: DeviceOrientationEvent): number | null {
    return alpha === null ? null : (360 - alpha + screen.orientation.angle) % 360
  }
}
