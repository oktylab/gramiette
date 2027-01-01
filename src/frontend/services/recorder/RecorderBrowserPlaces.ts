import type { Bytes } from '@/shared/utils/packed'
import type {
  RecorderAllowed,
  RecorderAsked,
  RecorderNoticed,
  RecorderPlaces,
  RecorderRead,
  RecorderRun,
} from './recorderPlaces'
import type { RecorderBrowserRecording } from './RecorderBrowserRecording'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecorderBrowserPlaces implements RecorderPlaces {
  private going: RecorderBrowserRecording | null = null
  private latest: GeolocationPosition | null = null

  readonly allowed = async (of: RecorderAsked): Promise<RecorderAllowed> => {
    if (of === 'steps') return 'absent'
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
        onNoticed({ provider: 'gps', lat, lon, acc })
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

  readonly start = async (run: RecorderRun): Promise<void> => (await this.recording()).start(run)
  readonly pause = async (): Promise<void> => (await this.recording()).pause()
  readonly resume = async (): Promise<void> => (await this.recording()).resume()
  readonly stop = async (): Promise<void> => (await this.recording()).stop()

  readonly read = async (id: string, from: number): Promise<RecorderRead> => (await this.recording()).read(id, from)

  readonly finish = async (id: string): Promise<ReadableStream<Bytes> | null> => (await this.recording()).finish(id)

  readonly openSettings = async (): Promise<void> => undefined
  readonly turnOn = async (): Promise<boolean> => true

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async recording(): Promise<RecorderBrowserRecording> {
    const { RecorderBrowserRecording } = await import('./RecorderBrowserRecording')
    this.going ??= new RecorderBrowserRecording({ allowed: () => this.allowed('place'), latest: () => this.latest })
    return this.going
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private headingOf({ alpha }: DeviceOrientationEvent): number | null {
    return alpha === null ? null : (360 - alpha + screen.orientation.angle) % 360
  }
}
