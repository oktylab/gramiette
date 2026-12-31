import type { ActivityClock } from '@/shared/schemas/activity/activities'
import { FASTEST_KMH, TRACK } from '@/shared/config/activity/activity'
import { SMOOTH, STANDING } from '@/shared/config/activity/smooth'
import { callNative, listenNative } from '@/frontend/services/phone/phoneBridge'
import type { RecorderAllowed, RecorderNoticed, RecorderPlaces, RecorderRead, RecorderRun } from './recorderPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Answer {
  text: string
  clock?: ActivityClock
  isOff: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecorderPhonePlaces implements RecorderPlaces {
  readonly allowed = async (): Promise<RecorderAllowed> =>
    (await this.call<{ allowed: RecorderAllowed }>('allowed')).allowed

  readonly ask = async (): Promise<boolean> => (await this.call<{ allowed: RecorderAllowed }>('ask')).allowed === 'yes'

  readonly watch = (onNoticed: (noticed: RecorderNoticed) => void): (() => void) => {
    listenNative('Recorder', 'watch', onNoticed)
    return () => void this.call('unwatch').catch(() => undefined)
  }

  readonly openSettings = async (): Promise<void> => {
    await this.call('openSettings')
  }

  readonly turnOn = async (): Promise<boolean> => (await this.call<{ isOn: boolean }>('turnOn')).isOn

  readonly start = async ({ notice, startedAt, id, seconds }: RecorderRun): Promise<void> => {
    const rules = { ...TRACK, ...SMOOTH, ...STANDING, fastestKmh: FASTEST_KMH.bike }
    await this.call('start', { ...rules, ...notice, id, seconds, startedAt: Date.parse(startedAt) })
  }

  readonly pause = async (): Promise<void> => {
    await this.call('pause')
  }

  readonly resume = async (): Promise<void> => {
    await this.call('resume')
  }

  readonly stop = async (): Promise<void> => {
    await this.call('stop')
  }

  readonly read = async (id: string, known: number): Promise<RecorderRead> => {
    const { text, clock, isOff } = await this.call<Answer>('read', { id, known })
    return { lines: text.split('\n').filter(Boolean), clock: clock ?? null, isOff }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private call<Answered>(method: string, options?: object): Promise<Answered> {
    return callNative<Answered>('Recorder', method, options)
  }
}
