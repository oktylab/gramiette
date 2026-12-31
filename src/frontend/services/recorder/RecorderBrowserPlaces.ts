import { RECORDER } from '@/frontend/config/recorder'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import type { ActivityClock } from '@/shared/schemas/activity/activities'
import { storagePhone } from '@/frontend/services/storage/StoragePhone'
import { stopped } from '@/frontend/utils/activity/activityClock'
import type { RecorderAllowed, RecorderNoticed, RecorderPlaces, RecorderRead, RecorderRun } from './recorderPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecorderBrowserPlaces implements RecorderPlaces {
  private id: string | null = null
  private startedAt = 0
  private lines: string[] = []
  private clock: ActivityClock | null = null
  private watching: number | null = null
  private isBreak = false
  private isRefused = false
  private heading: number | null = null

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
      ({ coords }) => onNoticed({ lat: coords.latitude, lon: coords.longitude, acc: coords.accuracy }),
      ({ code, PERMISSION_DENIED }) => code === PERMISSION_DENIED && onNoticed({ isOff: true }),
      { enableHighAccuracy: true, maximumAge: 5 * 1000 },
    )
    window.addEventListener('deviceorientationabsolute', turn)
    return () => {
      navigator.geolocation.clearWatch(watching)
      window.removeEventListener('deviceorientationabsolute', turn)
    }
  }

  readonly start = async ({ id, startedAt, seconds }: RecorderRun): Promise<void> => {
    this.lines = this.written(id)
    this.id = id
    this.startedAt = Date.parse(startedAt)
    this.clock = { seconds, goingSince: null }
    await this.resume()
  }

  readonly pause = async (): Promise<void> => {
    if (this.watching !== null) navigator.geolocation.clearWatch(this.watching)
    this.watching = null
    window.removeEventListener('deviceorientationabsolute', this.turn)
    if (this.clock) this.clock = stopped(this.clock, new Date())
    this.write()
  }

  readonly resume = async (): Promise<void> => {
    if (!this.clock || this.watching !== null) return
    this.isBreak = true
    this.isRefused = false
    this.heading = null
    window.addEventListener('deviceorientationabsolute', this.turn)
    this.clock = { ...this.clock, goingSince: new Date().toISOString() }
    this.watching = navigator.geolocation.watchPosition(this.add, this.fail, {
      enableHighAccuracy: true,
      maximumAge: 0,
    })
  }

  readonly stop = async (): Promise<void> => {
    await this.pause()
    this.clock = null
  }

  readonly read = async (id: string, known: number): Promise<RecorderRead> =>
    id === this.id
      ? { lines: this.lines.slice(known), clock: this.clock, isOff: this.isRefused }
      : { lines: this.written(id).slice(known), clock: null, isOff: (await this.allowed()) === 'no' }

  readonly openSettings = async (): Promise<void> => undefined
  readonly turnOn = async (): Promise<boolean> => true

  private readonly fail = ({ code, PERMISSION_DENIED }: GeolocationPositionError): void => {
    this.isRefused = code === PERMISSION_DENIED
  }

  private readonly turn = (event: DeviceOrientationEvent): void => {
    this.heading = this.headingOf(event) ?? this.heading
  }

  private readonly add = ({ coords, timestamp }: GeolocationPosition): void => {
    const { latitude, longitude, altitude, accuracy, speed } = coords
    const t = Math.max(0, Math.round((timestamp - this.startedAt) / 1000))
    const place = [
      t,
      latitude,
      longitude,
      altitude ?? '',
      accuracy,
      '',
      this.isBreak ? 1 : 0,
      speed ?? '',
      this.heading ?? '',
    ]
    this.lines.push(place.join(','))
    this.isBreak = false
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
