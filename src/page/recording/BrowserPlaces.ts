import type { ActivityClock } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { stopped } from '@/rules/activity/clock'
import type { Allowed, Noticed, Places, Read, Run } from './places'

const KEY = 'portion.recording'
const ANSWERS: Record<PermissionState, Allowed> = { granted: 'yes', denied: 'no', prompt: 'unasked' }
// Writing all of them again after each one would make a long walk slow.
const WRITE_EVERY = 10

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without the app: only while the page is open and the screen is on.
export class BrowserPlaces implements Places {
  private id: string | null = null
  private startedAt = 0
  private lines: string[] = []
  private clock: ActivityClock | null = null
  private watching: number | null = null
  private isBreak = false
  private isRefused = false
  private heading: number | null = null

  readonly allowed = async (): Promise<Allowed> => {
    if (!('geolocation' in navigator)) return 'no'
    try {
      const { state } = await navigator.permissions.query({ name: 'geolocation' })
      return ANSWERS[state]
    } catch {
      return 'unasked'
    }
  }

  readonly ask = (): Promise<boolean> =>
    new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve(true),
        ({ code, PERMISSION_DENIED }) => resolve(code !== PERMISSION_DENIED),
        { enableHighAccuracy: true, timeout: 10 * SECOND_MS },
      )
    })

  readonly watch = (onNoticed: (noticed: Noticed) => void): (() => void) => {
    const turn = (event: DeviceOrientationEvent): void => {
      const heading = headingOf(event)
      if (heading !== null) onNoticed({ heading })
    }
    onNoticed({ isOff: false })
    const watching = navigator.geolocation.watchPosition(
      ({ coords }) => onNoticed({ lat: coords.latitude, lon: coords.longitude, acc: coords.accuracy }),
      ({ code, PERMISSION_DENIED }) => code === PERMISSION_DENIED && onNoticed({ isOff: true }),
      { enableHighAccuracy: true, maximumAge: 5 * SECOND_MS },
    )
    window.addEventListener('deviceorientationabsolute', turn)
    return () => {
      navigator.geolocation.clearWatch(watching)
      window.removeEventListener('deviceorientationabsolute', turn)
    }
  }

  readonly start = async ({ id, startedAt, seconds }: Run): Promise<void> => {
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

  readonly read = async (id: string, known: number): Promise<Read> =>
    id === this.id
      ? { lines: this.lines.slice(known), clock: this.clock, isOff: this.isRefused }
      : { lines: this.written(id).slice(known), clock: null, isOff: (await this.allowed()) === 'no' }

  // A browser has no page of its own for it that a site could open.
  readonly openSettings = async (): Promise<void> => undefined
  // Nor can it switch anything on.
  readonly turnOn = async (): Promise<boolean> => true

  private readonly fail = ({ code, PERMISSION_DENIED }: GeolocationPositionError): void => {
    this.isRefused = code === PERMISSION_DENIED
  }

  private readonly turn = (event: DeviceOrientationEvent): void => {
    this.heading = headingOf(event) ?? this.heading
  }

  private readonly add = ({ coords, timestamp }: GeolocationPosition): void => {
    const { latitude, longitude, altitude, accuracy, speed } = coords
    const t = Math.max(0, Math.round((timestamp - this.startedAt) / SECOND_MS))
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
    if (this.lines.length % WRITE_EVERY === 0) this.write()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private write(): void {
    if (this.id) phoneStorage.set(KEY, [this.id, ...this.lines].join('\n'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private written(id: string): string[] {
    const [of, ...lines] = (phoneStorage.get(KEY) ?? '').split('\n')
    return of === id ? lines : []
  }
}

const headingOf = ({ alpha }: DeviceOrientationEvent): number | null =>
  alpha === null ? null : (360 - alpha + screen.orientation.angle) % 360
